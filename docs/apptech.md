# 오늘의 앱테크 운영

- 공개 페이지: `/apptech` 데일리 보기. 상단 날짜 선택기(최근 날짜 칩·날짜 드롭다운·이전/다음 날짜 버튼)로 날짜를 바꾸며, URL 쿼리 `?date=YYYY-MM-DD`로도 그날 아카이브를 열 수 있다(날짜를 지정하지 않으면 최신 날짜). 보관되지 않았거나 잘못된 날짜는 안내와 함께 보관된 날짜 목록을 보여준다. 과거 날짜를 볼 때는 "지난 날짜 아카이브" 배너와 "최신 목록으로" 버튼이 뜨고 참여 링크는 닫아둔다. 날짜 고정 CTA: `/apptech?date=YYYY-MM-DD#bulk`. `/api/apptech/v1/catalog`은 GET 전용으로 최신 공개 JSON을 제공한다.
- 발행 데이터(최신): `src/lib/apptech/catalog.json`. 검토한 소스 링크와 확인한 미션 메타데이터만 넣는다. 타인의 소개문은 복제하지 않으며, 실제 제공 여부를 시험 적립이나 자동 클릭으로 확인하지 않는다.
- 데일리 아카이브: 지난 날짜의 목록·합계·출처를 그대로 다시 볼 수 있도록 날짜별 스냅샷을 함께 보관한다.
  - `src/lib/apptech/history/YYYY-MM-DD.json`: 그 날짜에 발행한 카탈로그 스냅샷(파일명의 날짜 = JSON의 `date`). 한 번 발행한 과거 스냅샷은 수정하지 않는다. 같은 날짜의 검증된 보정만 새 내용으로 교체하고 `updatedAt`을 갱신한다.
  - `src/lib/apptech/history/index.json`: `{ "version": 1, "dates": ["YYYY-MM-DD", ...] }` 최신순 목록. 맨 앞이 `catalog.json`의 날짜와 같아야 하며, 보관된 날짜 파일과 정확히 일치해야 한다.
  - `src/lib/apptech/archive-files.ts`: 정적 JSON import 레지스트리. `scripts/apptech-publish.mjs`가 생성하므로 직접 고치지 않는다.
  - `src/lib/apptech/catalog.json`은 계속 최신(오늘) 카탈로그이며 `history/`의 최신 날짜 스냅샷과 내용이 같아야 한다. `src/lib/apptech/archive.ts`가 이 셋을 검증·로딩한다.
- 매일 업데이트 규칙:
  1. 새 카탈로그 JSON을 먼저 파일로 저장하고 `node --experimental-strip-types scripts/apptech-validate.mjs /path/to/candidate.json`으로 검증한다(기존 확인 절차 동일).
  2. `node --experimental-strip-types scripts/apptech-publish.mjs /path/to/candidate.json`을 실행한다. 이 스크립트가 `catalog.json` 갱신, `history/YYYY-MM-DD.json` 저장, `history/index.json`과 `archive-files.ts` 재생성, 전체 아카이브 재검증까지 한 번에 처리한다. 인자 없이 실행하면 현재 `catalog.json`을 그 날짜 스냅샷으로 아카이브에 반영한다. 과거 날짜 후보는 `catalog.json`을 뒤로 돌리지 않고 히스토리만 채운다.
  3. `node --experimental-strip-types scripts/apptech-validate.mjs`(인자 없이)로 최신 카탈로그 + 전체 히스토리 + 레지스트리 동기화를 확인하고, `node --experimental-strip-types --test scripts/apptech.test.mjs`와 빌드를 통과시킨 뒤 함께 커밋·배포한다.
- 원본 커뮤니티 이용 조건, robots 등 자동 수집 허용 범위를 확인하기 전에는 사람이 확인한 인풋만 사용한다. 이 기능은 커뮤니티를 직접 조회하거나 수집하지 않는다.
- 검토용: Opaque query를 절대 재작성하지 않는다. 새 링크 도메인·경로는 명시적으로 검토 후 allowlist의 검증 코드를 변경해야 한다. 날짜·실제로 비교한 UTC 시각(updatedAt), 완료 주기, 예약 시간, 포인트 상한과 개별 기기 조건을 검토한 뒤 교체한다. 그대로 확인할 수 없는 미션은 inactive로 표시하고 금액을 집계하지 않는다. ad ID 및 알려진 마케팅 전용 파라미터는 중복 판정에만 사용하며 발행 HTTPS 주소는 수정하지 않는다. 출처 인덱스(sourceRefs)는 개별 교차 검증 근거가 있을 때만 붙인다.
- 다음 날 새 JSON이 없으면 최신 날짜 카탈로그가 지난 내역으로 표시되고 이동 버튼을 막는다. 날짜는 KST 00:00에 바뀌며, 같은 날짜에서 시간대별 항목은 오픈 시간 이후 참여할 수 있다. 종료 시간이 명시된 경우 `expiresAt` 필드에 KST `HH:mm`으로 넣는다.
- 주간/월간 식별자는 날짜가 바뀌어도 유지해야 이전 수동 완료 기록이 유지된다. 반복 표기 여부는 로컬 기록만 반영하며, 네이버페이 계정별 적립 성공을 의미하지 않는다. 월간 완료는 해당 월 기준 최대 5회, 주간은 기록일로부터 KST 날짜 기준 7일 후에 다시 기록 가능하다.
- 완료 기록: 브라우저 `localStorage`의 `ggul.apptech.progress.v1`에 미션 id별 완료 날짜 배열로 저장한다. 날짜별 완료 여부는 그 날짜 기준(`completionCount(..., 날짜)`)으로 계산하므로 날짜를 바꿔 봐도 다른 날짜의 체크가 섞이지 않는다. 최신 날짜 보기는 오늘(KST) 기준, 아카이브 날짜 보기는 스냅샷 날짜 기준으로 완료 표시와 주간/월간 횟수를 보여준다. 과거 아카이브에서는 완료 표시를 새로 저장하지 않는다.
- 검증: `node --experimental-strip-types scripts/apptech-validate.mjs`(전체), `node --experimental-strip-types --test scripts/apptech.test.mjs` 및 웹에서 `/apptech`, `/apptech?date=YYYY-MM-DD`, JSON 엔드포인트 확인.

## 배포 체크

1. 배포 대상 브랜치 최신 커밋을 확인한다. 기존 데이터 보정이 아닌 새 날짜라면 json 날짜를 KST 당일로 맞춘다. 후보 파일을 검증한 뒤 `scripts/apptech-publish.mjs`로 `catalog.json`과 `history/YYYY-MM-DD.json`·`history/index.json`·`archive-files.ts`를 함께 갱신하고 검사·테스트를 실행한다. 자동 수집 실패나 출처 불분명 시 기존 파일을 강제로 발행하지 않는다.
2. 앱테크만 반영하는 웹 배포를 진행하고 운영 도메인에서 JSON의 date/status, 홈 마지막 확인 시각, 날짜 고정 CTA, 날짜가 다른 CTA의 안내, 아카이브 날짜(`/apptech?date=YYYY-MM-DD`)의 목록·합계·출처와 "지난 날짜 아카이브" 표시를 스모크 테스트한다. 미니앱 번들은 수정하지 않는다.
