---
index_order: 6
title: |-
  Shared Parking
  Payments
original_title: "공유주차 예금토큰 지급·결제 설계"
role: Solutions Architect
state: Completed
anchor: [1885, 585]
label_offset: 34
label_side: below
notes:
  - id: why-deposit-tokens
    category: Research
    title: Why Deposit Tokens?
    lang: ko
    paragraphs:
      - 예금토큰은 은행이 고객의 예금을 토큰 형태로 발행한 지급수단이다. 공유주차 이용자는 기존처럼 카드로 결제한다. 예금토큰은 건물이 주차 수익금을 관리하고 업체 대금을 지급하는 단계에서 쓴다.
    sections:
      - heading: 은행예금의 성격
        text: 발행은행에 대한 예금청구권이 유지되며, 같은 금액의 예금으로 다시 전환할 수 있다. 건물은 정산받은 예금을 예금토큰으로 1대1 전환해 보유하고 업체 대금에 쓴다.
      - heading: 프로그래밍 기능과 스마트계약
        text: 스마트계약으로 지급 대상·용도·기한을 정하고, 조건이 충족되면 지급을 자동으로 실행할 수 있다. 주차 수익금에는 주민이 합의한 지급 규칙을, 공공재원에는 구청이 정한 사용 조건을 적용한다.
      - heading: 통합원장과 은행 간 통용
        text: 통합원장에서 다른 은행 고객에게도 예금토큰으로 지급할 수 있다. 프로젝트 한강에서는 은행 간 결제에 한국은행의 기관용 디지털화폐를 쓴다. 팀 시연에서는 송금은행의 예금토큰 소각, 모의 기관용 디지털화폐를 이용한 은행 간 결제, 수취은행의 예금토큰 발행을 한 거래에서 확인했다.
  - id: payment-flow
    category: Design
    title: Payment Flow Diagram
    lang: ko
    paragraphs:
      - 이용자가 카드로 결제하면 PG사가 수수료 3%를 차감한다. 나머지 금액은 플랫폼 40%, 건물 60%로 배분한다. 건물 몫은 예금토큰으로 전환해 건물 지갑에 보관한다.
      - 건물 지갑에 표시된 세 재원 중 건물이 보유한 예금토큰 잔액은 주차 수익금이다. 개방 지원금과 과태료 연계 인센티브(제안)는 건물별 사용 한도다. 구청이 정한 사용 조건을 충족하면 구금고의 구청 지갑에서 업체로 지급한다.
      - 파란 실선은 예금토큰의 흐름을, 초록 점선은 조건·승인을, 빨간 점선은 조건 미충족 시 지급 거부를 나타낸다.
    figure:
      src: images/shared-parking-payments.png
      alt: 예금토큰 기반 공유주차 자금 흐름. 주차 수익금은 주민 합의에 따라 건물 지갑에서 지급한다. 개방 지원금과 과태료 연계 인센티브는 구청이 허용한 사용처에 한해 구청 지갑에서 지급한다.
      caption: 인하대학교 하나로 팀 × 하나금융TI · 최종 발표 18쪽
connections:
  - from: subsidy
    reason: The subsidy research informed how municipal grants could pay vendors in the shared parking project.
  - to: hangang
    controls: [[1734, 634], [1625, 747]]
    kind: revisited
    reason: The shared parking design led me back to Project Hangang’s rules for transfers between banks.
---

I designed the conditions for paying vendors from parking revenue or municipal grants in deposit tokens, including how payments settle between banks.
