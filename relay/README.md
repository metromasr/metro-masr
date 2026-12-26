# relay

GitHub's sign-in endpoints (`/login/device/code`, `/login/oauth/access_token`) send no
cross-origin header, so the dashboard on GitHub Pages cannot call them directly.
This tiny function pair forwards exactly those two calls and nothing else.

Deploy: Vercel project, root directory = `relay`, env `GH_CLIENT_ID` = the public client id
of the "Metro Masr Admin" OAuth app. No client secret is used (device flow = public client).
