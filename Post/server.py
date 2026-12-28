"""Two-person WebRTC signaling lab. No media or chat is relayed by this server."""
import asyncio, json, os, re, secrets, time
from collections import defaultdict, deque
from pathlib import Path
from aiohttp import web, WSMsgType
ROOT = Path(__file__).resolve().parent
rooms = {}
rate = defaultdict(deque)
MAX_ROOMS = 500

def limited(ip):
    now = time.monotonic(); q = rate[ip]
    while q and q[0] < now-60: q.popleft()
    if len(q)>=20: return True
    q.append(now); return False

async def send(ws, data):
    if ws is not None and not ws.closed:
        try: await ws.send_json(data)
        except (ConnectionError, RuntimeError): pass

async def index(request):
    return web.FileResponse(ROOT/'index.html', headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(self), microphone=(self), display-capture=(self)'})

async def config(request):
    # Optional operator-supplied ICE config. Use short-lived TURN credentials in production.
    ice = json.loads(os.environ.get('ICE_SERVERS_JSON','[]'))
    return web.json_response({'iceServers':ice}, headers={'Cache-Control':'no-store'})

async def socket(request):
    origin = request.headers.get('Origin','')
    allowed = os.environ.get('PUBLIC_ORIGIN') or f'{request.scheme}://{request.host}'
    if origin != allowed: raise web.HTTPForbidden(text='Origin not allowed')
    if limited(request.remote or 'unknown'): raise web.HTTPTooManyRequests()
    ws = web.WebSocketResponse(heartbeat=20,max_msg_size=131072); await ws.prepare(request)
    token = None; role = None; messages = deque()
    try:
        async for msg in ws:
            if msg.type != WSMsgType.TEXT: continue
            now=time.monotonic()
            while messages and messages[0]<now-10: messages.popleft()
            if len(messages)>=240: await ws.close(code=1008,message=b'Rate limit'); break
            messages.append(now)
            try: d=json.loads(msg.data)
            except (ValueError,TypeError): continue
            if not isinstance(d,dict): continue
            kind=d.get('type')
            if role is None:
                if kind=='create' and isinstance(d.get('number'),str) and re.fullmatch(r'[0-9]{4}',d['number']):
                    if len(rooms)>=MAX_ROOMS: await send(ws,{'type':'error','message':'Server busy.'}); continue
                    token=secrets.token_urlsafe(24); role='host'
                    rooms[token]={'number':d['number'],'host':ws,'guest':None,'approved':False,'created':now}
                    await send(ws,{'type':'created','invite':d['number']+'-'+token})
                elif kind=='join' and isinstance(d.get('invite'),str):
                    number,sep,key=d['invite'].partition('-'); r=rooms.get(key)
                    if not sep or not r or r['number']!=number or now-r['created']>900:
                        await send(ws,{'type':'error','message':'Invalid or expired invitation.'}); continue
                    if r['guest'] is not None:
                        await send(ws,{'type':'error','message':'Room is full.'}); continue
                    r['guest']=ws; token=key; role='guest'
                    await send(ws,{'type':'waiting'}); await send(r['host'],{'type':'join-request'})
                else: await send(ws,{'type':'error','message':'Invalid request.'})
                continue
            r=rooms.get(token)
            if r is None: break
            if kind=='approve' and role=='host' and r['guest'] and not r['approved']:
                r['approved']=True
                await send(r['guest'],{'type':'ready','role':'guest'}); await send(ws,{'type':'ready','role':'host'})
            elif kind=='decline' and role=='host' and r['guest'] and not r['approved']:
                guest=r['guest']; r['guest']=None; await send(guest,{'type':'ended','message':'Host declined the request.'}); await guest.close()
            elif kind=='end': break
            elif r['approved'] and kind in ('description','candidate','video-request','video-accept','video-decline','video-off','screen-on','screen-off'):
                target=r['guest'] if role=='host' else r['host']
                await send(target,d)
    finally:
        r=rooms.get(token)
        if r:
            if role=='guest' and r['guest'] is ws and not r['approved']:
                r['guest']=None; await send(r['host'],{'type':'guest-left'})
            elif (role=='host' and r['host'] is ws) or (role=='guest' and r['guest'] is ws):
                rooms.pop(token,None)
                other=r['guest'] if role=='host' else r['host']
                await send(other,{'type':'ended','message':'Other participant left.'})
                if other is not None and not other.closed: await other.close()
    return ws

async def cleanup(app):
    async def sweep():
        while True:
            await asyncio.sleep(60); now=time.monotonic()
            for key,r in list(rooms.items()):
                if not r['approved'] and now-r['created']>900:
                    rooms.pop(key,None)
                    for w in (r['host'],r['guest']):
                        if w is not None: await send(w,{'type':'ended','message':'Invitation expired.'}); await w.close()
            for ip,q in list(rate.items()):
                if not q or q[-1]<now-60: rate.pop(ip,None)
    task=asyncio.create_task(sweep()); yield; task.cancel()
    try: await task
    except asyncio.CancelledError: pass

app=web.Application(); app.router.add_get('/',index); app.router.add_get('/index.html',index); app.router.add_get('/config',config); app.router.add_get('/signal',socket); app.cleanup_ctx.append(cleanup)
if __name__=='__main__': web.run_app(app,host=os.environ.get('HOST','127.0.0.1'),port=int(os.environ.get('PORT','8080')))
