# Google Calendar 연동 다음 단계

MVP의 저장소와 웹 API는 Google Calendar 연동을 쉽게 추가할 수 있도록 `CalendarRepository` 뒤에 격리되어 있습니다.

구현 순서는 다음과 같습니다.

1. Google Cloud 프로젝트에서 Google Calendar API를 활성화한다.
2. OAuth 동의 화면과 웹 애플리케이션 OAuth 클라이언트를 만든다.
3. `GET /auth/google`, `GET /auth/google/callback`을 추가한다.
4. 서버별로 암호화된 refresh token과 연결된 calendar ID를 저장한다.
5. 내부 이벤트 생성·수정·삭제 후 Google Calendar API에 반영한다.
6. Google Calendar 변경사항은 sync token 또는 주기적 polling으로 가져온다.
7. 충돌 시 `updated` 시각 기준으로 처리하고 감사 로그를 남긴다.

Google 인증 정보는 `.env` 또는 호스팅 환경변수로만 관리하며, 이벤트의 민감한 상세 내용은 디스코드 공개 채널에 자동 게시하지 않는 것을 기본값으로 합니다.
