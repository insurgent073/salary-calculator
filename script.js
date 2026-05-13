/**
 * 연봉 실수령액 계산기
 *
 * 본 스크립트는 대한민국 근로소득자 기준의 4대보험/세금 근사 계산을 수행한다.
 * 실제 고시 요율 및 간이세액표와 완전히 동일하지 않으며, 일반적인 연봉계산기
 * 수준의 근사 결과를 제공한다. 회사 정책, 비과세 항목, 최신 세법/요율에 따라
 * 실제 수령액과 차이가 발생할 수 있다.
 */

// ===== 요율 상수 (2024~2025 일반 근사 기준) =====
const RATES = {
  // 국민연금 (근로자 부담분 4.5%)
  PENSION: 0.045,
  // 국민연금 기준소득 상/하한 (월 기준, 근사)
  PENSION_MIN_BASE: 370000,
  PENSION_MAX_BASE: 5900000,

  // 건강보험 (근로자 부담분 3.545%)
  HEALTH: 0.03545,
  // 장기요양보험 (건강보험료 × 12.95%)
  LONG_TERM_CARE: 0.1295,

  // 고용보험 (근로자 부담분 0.9%)
  EMPLOYMENT: 0.009,
};

// ===== 유틸 함수 =====

/**
 * 숫자를 천 단위 콤마가 포함된 문자열로 변환한다.
 */
function formatNumber(num) {
  const safe = Math.round(Number(num) || 0);
  return safe.toLocaleString("ko-KR");
}

/**
 * 콤마/공백이 포함된 문자열에서 숫자만 추출하여 정수로 반환한다.
 */
function parseNumber(str) {
  if (str === null || str === undefined) return 0;
  const cleaned = String(str).replace(/[^0-9]/g, "");
  if (cleaned === "") return 0;
  return parseInt(cleaned, 10);
}

// ===== 개별 공제 계산 함수 =====

/**
 * 국민연금 계산 (월 기준).
 * 월 급여 총액에 기준소득월액 상/하한을 적용 후 4.5%.
 */
function calculatePension(monthlyGross) {
  const base = Math.min(
    Math.max(monthlyGross, RATES.PENSION_MIN_BASE),
    RATES.PENSION_MAX_BASE
  );
  return Math.round(base * RATES.PENSION);
}

/**
 * 건강보험 계산 (월 기준).
 */
function calculateHealth(monthlyGross) {
  return Math.round(monthlyGross * RATES.HEALTH);
}

/**
 * 장기요양보험 계산 (월 기준).
 * 건강보험료 × 장기요양보험율.
 */
function calculateLongTermCare(healthInsurance) {
  return Math.round(healthInsurance * RATES.LONG_TERM_CARE);
}

/**
 * 고용보험 계산 (월 기준).
 */
function calculateEmployment(monthlyGross) {
  return Math.round(monthlyGross * RATES.EMPLOYMENT);
}

/**
 * 소득세 근사 계산 (월 기준).
 *
 * ※ 본 함수는 근로소득 간이세액표를 정확히 구현하지 않은 간이 계산이며,
 *   실제 급여명세서상 원천징수액과 차이가 있을 수 있다.
 *
 * 단순화된 누진세율을 월 환산소득(과세표준 추정치)에 적용하고,
 * 부양가족 수(본인 포함)와 자녀 수에 따른 공제를 차감한다.
 */
function calculateIncomeTax(monthlyGross, familyCount, childCount) {
  // 1) 비과세 추정 (식대 등) 차감: 월 20만원 근사
  const nonTaxable = 200000;
  const taxableMonthly = Math.max(0, monthlyGross - nonTaxable);

  // 2) 근로소득공제 (연 환산 후 구간별 공제율 근사 적용)
  const annualTaxable = taxableMonthly * 12;
  let earnedIncomeDeduction = 0;
  if (annualTaxable <= 5000000) {
    earnedIncomeDeduction = annualTaxable * 0.7;
  } else if (annualTaxable <= 15000000) {
    earnedIncomeDeduction = 3500000 + (annualTaxable - 5000000) * 0.4;
  } else if (annualTaxable <= 45000000) {
    earnedIncomeDeduction = 7500000 + (annualTaxable - 15000000) * 0.15;
  } else if (annualTaxable <= 100000000) {
    earnedIncomeDeduction = 12000000 + (annualTaxable - 45000000) * 0.05;
  } else {
    earnedIncomeDeduction = 14750000 + (annualTaxable - 100000000) * 0.02;
  }
  // 근로소득공제 상한 2,000만원 근사
  earnedIncomeDeduction = Math.min(earnedIncomeDeduction, 20000000);

  // 3) 인적공제 (본인 포함 부양가족 1인당 연 150만원)
  const personalDeduction = familyCount * 1500000;

  // 4) 과세표준 추정
  const taxBase = Math.max(
    0,
    annualTaxable - earnedIncomeDeduction - personalDeduction
  );

  // 5) 누진세율 적용 (소득세법 기본세율 근사)
  let annualTax = 0;
  if (taxBase <= 14000000) {
    annualTax = taxBase * 0.06;
  } else if (taxBase <= 50000000) {
    annualTax = 840000 + (taxBase - 14000000) * 0.15;
  } else if (taxBase <= 88000000) {
    annualTax = 6240000 + (taxBase - 50000000) * 0.24;
  } else if (taxBase <= 150000000) {
    annualTax = 15360000 + (taxBase - 88000000) * 0.35;
  } else if (taxBase <= 300000000) {
    annualTax = 37060000 + (taxBase - 150000000) * 0.38;
  } else if (taxBase <= 500000000) {
    annualTax = 94060000 + (taxBase - 300000000) * 0.4;
  } else if (taxBase <= 1000000000) {
    annualTax = 174060000 + (taxBase - 500000000) * 0.42;
  } else {
    annualTax = 384060000 + (taxBase - 1000000000) * 0.45;
  }

  // 6) 근로소득세액공제 (산출세액 × 55%, 한도 단순화 적용)
  const earnedIncomeTaxCredit = Math.min(annualTax * 0.55, 740000);
  annualTax = Math.max(0, annualTax - earnedIncomeTaxCredit);

  // 7) 자녀세액공제 (1명 15만원, 2명 35만원, 3명 이상 65만원 + 추가 1명당 30만원)
  let childTaxCredit = 0;
  if (childCount === 1) childTaxCredit = 150000;
  else if (childCount === 2) childTaxCredit = 350000;
  else if (childCount >= 3) childTaxCredit = 650000 + (childCount - 3) * 300000;
  annualTax = Math.max(0, annualTax - childTaxCredit);

  // 8) 월 환산
  return Math.round(annualTax / 12);
}

/**
 * 지방소득세 (소득세의 10%).
 */
function calculateLocalTax(incomeTax) {
  return Math.round(incomeTax * 0.1);
}

// ===== 통합 계산 함수 =====

/**
 * 연봉 기반 월별 공제 및 실수령액을 계산한다.
 *
 * @param {number} annualSalary - 연봉 (원)
 * @param {number} familyCount  - 부양가족 수 (본인 포함, 최소 1)
 * @param {number} childCount   - 자녀 수 (최소 0)
 * @returns {object} 월/연 단위 계산 결과
 */
function calculateSalary(annualSalary, familyCount, childCount) {
  const safeAnnual = Math.max(0, Math.round(annualSalary || 0));
  const safeFamily = Math.max(1, Math.floor(familyCount || 1));
  const safeChild = Math.max(0, Math.floor(childCount || 0));

  const monthlyGross = Math.round(safeAnnual / 12);

  const pension = calculatePension(monthlyGross);
  const health = calculateHealth(monthlyGross);
  const longTermCare = calculateLongTermCare(health);
  const employment = calculateEmployment(monthlyGross);
  const incomeTax = calculateIncomeTax(monthlyGross, safeFamily, safeChild);
  const localTax = calculateLocalTax(incomeTax);

  const deductionTotal =
    pension + health + longTermCare + employment + incomeTax + localTax;
  const netMonthly = monthlyGross - deductionTotal;
  const netAnnual = netMonthly * 12;

  return {
    annual: safeAnnual,
    monthlyGross,
    pension,
    health,
    longTermCare,
    employment,
    incomeTax,
    localTax,
    deductionTotal,
    netMonthly,
    netAnnual,
  };
}

// ===== 렌더링 =====

/**
 * 계산 결과를 화면 DOM에 출력한다.
 */
function renderResult() {
  // 1) 입력값 읽기
  const annualSalary = parseNumber(document.getElementById("annualSalary").value);
  const familyCount = Math.max(
    1,
    parseInt(document.getElementById("familyCount").value, 10) || 1
  );
  const childCount = Math.max(
    0,
    parseInt(document.getElementById("childCount").value, 10) || 0
  );
  const raiseRate = Math.max(
    0,
    parseFloat(document.getElementById("raiseRate").value) || 0
  );

  // 2) 현재 / 인상 후 계산
  const current = calculateSalary(annualSalary, familyCount, childCount);
  const raisedAnnual = Math.round(annualSalary * (1 + raiseRate / 100));
  const raised = calculateSalary(raisedAnnual, familyCount, childCount);

  // 3) 현재 카드 렌더링
  setText("currentAnnual", `${formatNumber(current.annual)} 원`);
  setText("currentGrossMonthly", `${formatNumber(current.monthlyGross)} 원`);
  setText("currentPension", `${formatNumber(current.pension)} 원`);
  setText("currentHealth", `${formatNumber(current.health)} 원`);
  setText("currentCare", `${formatNumber(current.longTermCare)} 원`);
  setText("currentEmployment", `${formatNumber(current.employment)} 원`);
  setText("currentIncomeTax", `${formatNumber(current.incomeTax)} 원`);
  setText("currentLocalTax", `${formatNumber(current.localTax)} 원`);
  setText(
    "currentDeductionTotal",
    `${formatNumber(current.deductionTotal)} 원`
  );
  setText("currentNetMonthly", `${formatNumber(current.netMonthly)} 원`);
  setText("currentNetAnnual", `${formatNumber(current.netAnnual)} 원`);

  // 4) 인상 후 카드 렌더링
  setText("raisedRate", `${raiseRate} %`);
  setText("raisedAnnual", `${formatNumber(raised.annual)} 원`);
  setText("raisedGrossMonthly", `${formatNumber(raised.monthlyGross)} 원`);
  setText("raisedPension", `${formatNumber(raised.pension)} 원`);
  setText("raisedHealth", `${formatNumber(raised.health)} 원`);
  setText("raisedCare", `${formatNumber(raised.longTermCare)} 원`);
  setText("raisedEmployment", `${formatNumber(raised.employment)} 원`);
  setText("raisedIncomeTax", `${formatNumber(raised.incomeTax)} 원`);
  setText("raisedLocalTax", `${formatNumber(raised.localTax)} 원`);
  setText("raisedDeductionTotal", `${formatNumber(raised.deductionTotal)} 원`);
  setText("raisedNetMonthly", `${formatNumber(raised.netMonthly)} 원`);
  setText("raisedNetAnnual", `${formatNumber(raised.netAnnual)} 원`);

  // 5) 비교 카드 렌더링
  const diffAnnual = raised.annual - current.annual;
  const diffGrossMonthly = raised.monthlyGross - current.monthlyGross;
  const diffDeduction = raised.deductionTotal - current.deductionTotal;
  const diffNetMonthly = raised.netMonthly - current.netMonthly;
  const diffNetAnnual = raised.netAnnual - current.netAnnual;

  setText("diffAnnual", `${formatSigned(diffAnnual)} 원`);
  setText("diffGrossMonthly", `${formatSigned(diffGrossMonthly)} 원`);
  setText("diffDeduction", `${formatSigned(diffDeduction)} 원`);
  setText("diffNetMonthly", `${formatSigned(diffNetMonthly)} 원`);
  setText("diffNetAnnual", `${formatSigned(diffNetAnnual)} 원`);
}

/**
 * 부호 포함 숫자 문자열 (+/-) 반환.
 */
function formatSigned(num) {
  const rounded = Math.round(num || 0);
  if (rounded > 0) return `+${formatNumber(rounded)}`;
  if (rounded < 0) return `-${formatNumber(Math.abs(rounded))}`;
  return "0";
}

/**
 * DOM 요소 텍스트를 안전하게 설정한다.
 */
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

// ===== 이벤트 바인딩 =====

document.addEventListener("DOMContentLoaded", () => {
  const annualInput = document.getElementById("annualSalary");
  const familyInput = document.getElementById("familyCount");
  const childInput = document.getElementById("childCount");
  const raiseInput = document.getElementById("raiseRate");
  const calcBtn = document.getElementById("calcBtn");
  const resetBtn = document.getElementById("resetBtn");

  // 연봉 입력 자동 콤마 포맷팅
  annualInput.addEventListener("input", (e) => {
    const value = parseNumber(e.target.value);
    e.target.value = value === 0 ? "" : formatNumber(value);
    renderResult();
  });

  // 음수 방지 및 자동 계산
  familyInput.addEventListener("input", (e) => {
    const v = parseInt(e.target.value, 10);
    if (isNaN(v) || v < 1) e.target.value = 1;
    renderResult();
  });

  childInput.addEventListener("input", (e) => {
    const v = parseInt(e.target.value, 10);
    if (isNaN(v) || v < 0) e.target.value = 0;
    renderResult();
  });

  raiseInput.addEventListener("input", (e) => {
    const v = parseFloat(e.target.value);
    if (isNaN(v) || v < 0) e.target.value = 0;
    renderResult();
  });

  // 버튼
  calcBtn.addEventListener("click", renderResult);

  resetBtn.addEventListener("click", () => {
    annualInput.value = "";
    familyInput.value = 1;
    childInput.value = 0;
    raiseInput.value = 0;
    renderResult();
  });

  // 초기 렌더링
  renderResult();
});
