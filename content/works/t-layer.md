---
index_order: 10
title: T-Layer
role: Solutions Architect
state: Completed
url: https://github.com/BuidlHack-2026-DarkPool-Lite/T-LAYER
anchor: [175, 955]
label_offset: 104
label_side: above
notes:
  - id: problem
    category: Research
    title: Problem
    lang: ko
    paragraphs:
      - 큰 주문은 시장가격에 어떤 영향을 줄까? 주문이 체결되기 전에 거래 의도가 드러나면 어떤 일이 생길까?
    sections:
      - heading: 시장 충격
        text: 최우선 매도 호가에 쌓인 물량보다 큰 매수 주문을 즉시 체결하려면 더 높은 가격에 나온 물량까지 사야 한다. 이때 평균 체결가는 처음 본 최우선 매도 호가보다 높아진다.
      - heading: 정보 노출
        text: 체결 전에 주문 방향과 수량이 알려지면 다른 참여자가 거래 의도를 짐작하고 호가를 바꿀 수 있다. T-Layer는 주문을 공개하지 않고 거래 상대를 찾는 방법을 실험했다.
  - id: concepts
    category: Research
    title: Concepts
    lang: ko
    paragraphs:
      - OTC와 다크풀은 각각 거래가 이뤄지는 경로와 주문의 공개 범위를 설명한다. AMM과 오더북을 비교할 때는 누구를 상대로 어떤 가격에 거래하는지 살펴본다.
    sections:
      - heading: OTC · 장외거래
        text: 거래소 밖에서 당사자끼리 또는 딜러를 통해 가격과 수량 등 거래 조건을 정한다.
      - heading: 다크풀
        text: 체결 전에 매수·매도 호가를 시장에 공개하지 않고 주문을 매칭하는 거래 시스템이다.
      - heading: AMM · 자동화 마켓 메이커
        text: 유동성 공급자가 자산을 풀에 맡긴다. 거래자는 풀을 상대로 거래하고, 풀의 상태와 가격 결정 공식에 따라 교환 비율이 달라진다.
      - heading: 오더북 · 주문장
        text: 매수·매도 주문을 가격과 수량에 따라 모아 둔다. 양쪽의 가격 조건이 맞으면 정해진 우선순위에 따라 체결한다. 주문장의 공개 범위는 거래 시스템마다 다르다.
  - id: architecture
    category: Design
    title: Architecture
    lang: ko
    paragraphs:
      - T-Layer는 주문을 모아 체결 후보를 찾는 과정과 실제 자산을 교환하는 과정을 분리했다.
    sections:
      - heading: 주문 접수와 예치
        text: 거래자는 자산을 에스크로에 예치하고 매수·매도 방향, 지정가, 수량을 제출한다. 백엔드는 지갑 주소를 제외하고 주문 ID와 거래 조건을 매칭 모델에 전달한다.
      - heading: 비공개 주문 매칭
        text: 가격 차이 최소화, 체결량 극대화, 가격과 체결량의 균형을 각각 우선하는 세 가지 전략으로 체결 후보를 만든다. 유효한 후보가 여러 개면 평가 모델이 하나를 고른다.
      - heading: 후검증과 온체인 정산
        text: 매칭 엔진이 체결가와 수량을 다시 확인한다. 검증을 통과한 결과를 서명해 BNB Chain 테스트넷에 제출하면 에스크로 계약이 양쪽 자산을 한 거래에서 교환한다.
  - id: contribution
    category: Build
    title: Contribution
    lang: ko
    paragraphs:
      - 내가 맡은 부분은 실시간 가격 데이터 연동과 AI 주문 매칭 모듈이다.
    sections:
      - heading: 실시간 가격 데이터 연동
        text: Binance, Chainlink, PancakeSwap의 가격 데이터를 연동했다. 수집한 가격의 중앙값을 기준으로 이상치를 걸러 매칭에 사용할 공정가를 구했다.
      - heading: AI 주문 매칭
        text: 주문과 공정가를 매칭 모듈에 전달하고, 체결 후보를 백엔드로 돌려주는 데이터 형식을 팀과 조율했다.
      - heading: 체결가와 수량 후검증
        text: 체결가가 매도 지정가 이상이고 매수 지정가 이하인지, 체결 수량이 양쪽 주문의 잔여 수량을 넘지 않는지 확인했다.
  - id: review
    category: Reflection
    title: Review
    lang: ko
    paragraphs:
      - 체결 후보를 어떻게 고를까? 그 과정에서 주문 정보는 어디까지 보호할 수 있을까?
    sections:
      - heading: AI를 선택한 이유
        text: 같은 주문이라도 가격 차이가 작은 쌍을 우선할 때와 전체 체결량을 우선할 때 결과가 달라진다. 여러 전략으로 체결 후보를 만들고 가격과 체결량을 비교하기 위해 AI를 사용했다.
      - heading: TEE를 선택한 이유
        text: 매칭에는 주문의 가격과 수량이 필요하다. 이 정보를 처리하는 동안 외부에서 들여다보기 어렵도록 AI 추론에 신뢰 실행 환경(TEE)을 사용했다.
      - heading: 한계
        text: 평가 모델은 제시된 후보끼리만 비교한다. 선택한 결과가 가능한 모든 조합 중 최선인지는 알 수 없다. 또 TEE 밖에서 백엔드가 접수하는 주문과 정산 후 온체인에 남는 정보는 별도로 살펴봐야 한다.
connections:
  - to: custody-otc
    kind: topic
    reason: T-Layer matched private buy and sell orders. How would a custodian compare firm quotes from several dealers for a single corporate order?
---

I worked on live pricing and AI order matching for our BUIDL Hack 2026 OTC prototype. Before settlement on BNB Chain testnet, we checked each proposed trade against both traders’ price limits and remaining quantities.
