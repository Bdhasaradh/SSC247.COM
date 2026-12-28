# Friends Connect — private WebRTC educational lab

This is source code, not a hosted service. Use with a known, trusted contact. Do not publish as an age-restricted or anonymous calling service. No age verification or moderation service is included.

## Run locally

1. Install Python 3.11+.
2. Open a terminal in this directory.
3. Run `python -m pip install -r requirements.txt`.
4. Run `python server.py`.
5. Open `http://localhost:8080` in a browser. Open a second tab or browser for a local test. Allow microphone access on each device. Create an invitation, join with the full invitation, then approve the join on the host. Audio starts first; a video request requires acceptance. The requester must explicitly enable their camera after acceptance.

## Two different devices / internet

Host the Python service behind an HTTPS reverse proxy which supports WebSocket upgrades at `/signal`; forward `/` and `/config` as well. Set `PUBLIC_ORIGIN` to the exact HTTPS origin (no trailing slash), `HOST` to the appropriate private bind address, and `PORT` to the assigned port. Configure `ICE_SERVERS_JSON` with your authorized ICE/STUN/TURN server configuration. The default is no external ICE server; that can work locally but is not sufficient for reliable internet calls. Do not expose long-lived TURN credentials. Production TURN credentials should be short-lived and issued to authenticated users. Public deployment needs independent age assurance, moderation, abuse reporting, authentication, operational monitoring, and security review. Hosting and TURN may cost money. A static site alone cannot run the backend.

## Permissions and limitations

Microphone, camera, display capture and audio output selection are controlled by the browser/device. No code can grant them for the user. Screen sharing and speaker selection support varies by platform. Switching the app's internal tabs keeps the peer connection; leaving/reloading/closing the browser page or losing the network may terminate it. The app does not block screenshots, browser inspection, or accessibility shortcuts. Chat is limited to 2,000 characters per in-call message, with up to 100 displayed messages in memory; no 15-second disappearing-message function or guaranteed deletion of copies. The encryption panel supports variable-length text, subject to browser memory and sharing limits. Its expiry is client-clock-based and not an irrevocable expiration; the super code contains decryption material and must be protected. The five-digit PIN alone is not secure. Signaling is handled by the server; standard WebRTC transport encrypts media and data channels, but this is not a security-audited messaging product. No production-grade peer identity verification is implemented. Browser permission prompts, real network conditions and OS behavior remain outside the application's control.

## Validation

Python compilation and JavaScript syntax checks passed. Automated local WebSocket tests passed: room creation, wrong invite rejection, two-person capacity, host approval, relay in both directions, end-call and invite invalidation. Full browser media integration testing could not run in the build environment due to local URL access restrictions. Real audio/video, camera, screen sharing, network traversal and mobile compatibility are not verified here.
