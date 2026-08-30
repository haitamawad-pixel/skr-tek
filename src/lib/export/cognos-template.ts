/** עמודות תבנית COGNOS (A–AV) — מקור: תבנית Cognos הארגונית */
export const COGNOS_TEMPLATE_HEADERS: readonly string[] = [
  "RECORD TYPE",
  "YEAR",
  "MONTH",
  "VERSION (ACT-FCT-BDG)",
  "COMPANY",
  "LOCAL PERSONAL ID",
  "SURNAME",
  "NAME",
  "BIRTH DATE",
  "GENDER",
  "NATIONAL PERSONAL CODE",
  "LOCAL EMPLOYEE QUALIFICATION",
  "% PART-TIME",
  "HIRING DATE",
  "EXIT DATE",
  "LOCAL TYPE OF CONTRACT",
  "LOCAL COST CENTRE",
  "CURRENCY",
  "WAGES & SALARY",
  "CONTRIBUTION ON WAGES & SALARY",
  "BONUS",
  "CONTRIBUTION ON BONUS",
  "SEVERANCE PAYROLL",
  "THEORETICAL MONTHLY SALARY",
  "LUMP SUM",
  "THEORETICAL WORKING HOURS",
  "WORKED HOURS",
  "ILLNESS HOURS",
  "ACCIDENT HOURS",
  "MATERNITY LEAVE",
  "WAGES GUARANTEE FUND (CIG) HOURS",
  "OTHER LEAVE",
  "PAID UNIONS HOURS",
  "STRIKE HOURS",
  "PAID HOLIDAY HOURS",
  "NEGATIVE FLEXIBILITY/BANK HOURS UTILIZATION",
  "HOUR BANK PAID/POSITIVE FLEXIBILITY",
  "PAID OVERTIME HOURS",
  "Gross Yearly Base Salary",
  "Gross Yearly Total Salary",
  "Gross Monthly Base Salary",
  "COST ELEMENT 4",
  "COST ELEMENT 5",
  "COST ELEMENT 6",
  "COST ELEMENT 7",
  "COST ELEMENT 8",
  "COST ELEMENT 9",
  "COST ELEMENT 10",
] as const;

/** מיפוי אינדקס עמודה (1-based, כמו Excel) */
export const CognosCol = {
  RECORD_TYPE: 1,
  YEAR: 2,
  MONTH: 3,
  VERSION: 4,
  COMPANY: 5,
  LOCAL_PERSONAL_ID: 6,
  SURNAME: 7,
  NAME: 8,
  BIRTH_DATE: 9,
  GENDER: 10,
  NATIONAL_PERSONAL_CODE: 11,
  LOCAL_EMPLOYEE_QUALIFICATION: 12,
  PART_TIME_PCT: 13,
  HIRING_DATE: 14,
  EXIT_DATE: 15,
  LOCAL_TYPE_OF_CONTRACT: 16,
  LOCAL_COST_CENTRE: 17,
  CURRENCY: 18,
  WAGES_AND_SALARY: 19,
  CONTRIBUTION_ON_WAGES: 20,
  BONUS: 21,
  CONTRIBUTION_ON_BONUS: 22,
  SEVERANCE_PAYROLL: 23,
  THEORETICAL_MONTHLY_SALARY: 24,
  LUMP_SUM: 25,
  THEORETICAL_WORKING_HOURS: 26,
  WORKED_HOURS: 27,
  ILLNESS_HOURS: 28,
  ACCIDENT_HOURS: 29,
  MATERNITY_LEAVE: 30,
  CIG_HOURS: 31,
  OTHER_LEAVE: 32,
  PAID_UNIONS_HOURS: 33,
  STRIKE_HOURS: 34,
  PAID_HOLIDAY_HOURS: 35,
  NEGATIVE_FLEX_HOURS: 36,
  POSITIVE_FLEX_HOURS: 37,
  PAID_OVERTIME_HOURS: 38,
  GROSS_YEARLY_BASE: 39,
  GROSS_YEARLY_TOTAL: 40,
  GROSS_MONTHLY_BASE: 41,
  COST_ELEMENT_4: 42,
  COST_ELEMENT_5: 43,
  COST_ELEMENT_6: 44,
  COST_ELEMENT_7: 45,
  COST_ELEMENT_8: 46,
  COST_ELEMENT_9: 47,
  COST_ELEMENT_10: 48,
} as const;

export const COGNOS_COLUMN_COUNT = COGNOS_TEMPLATE_HEADERS.length;

export const COGNOS_DEFAULTS = {
  recordType: "ACT",
  version: "ACT",
  currency: "ILS",
  company: process.env.COGNOS_COMPANY ?? "",
} as const;

export interface CognosEmployeeMaster {
  employeeNumber: string;
  lastName: string;
  firstName: string;
  idNumber: string | null;
  jobCode: string | null;
  department: string | null;
  globalBudgetCode: string | null;
  employmentStatus: string | null;
  startDate: Date | null;
  endDate: Date | null;
}

export interface CognosSalaryRow {
  employeeNumber: string;
  amount: number;
}

export interface CognosExtraHours {
  paidHolidayHours?: number | null;
}

export function fillCognosDataRow(
  sheet: { cell: (row: number, col: number) => { value: (v: unknown) => unknown } },
  row: number,
  month: number,
  year: number,
  master: CognosEmployeeMaster,
  salary: CognosSalaryRow,
  extra?: CognosExtraHours
) {
  const set = (col: number, value: unknown) => {
    if (value !== null && value !== undefined && value !== "") {
      sheet.cell(row, col).value(value);
    }
  };

  set(CognosCol.RECORD_TYPE, COGNOS_DEFAULTS.recordType);
  set(CognosCol.YEAR, year);
  set(CognosCol.MONTH, month);
  set(CognosCol.VERSION, COGNOS_DEFAULTS.version);
  if (COGNOS_DEFAULTS.company) set(CognosCol.COMPANY, COGNOS_DEFAULTS.company);

  set(CognosCol.LOCAL_PERSONAL_ID, master.employeeNumber);
  set(CognosCol.SURNAME, master.lastName);
  set(CognosCol.NAME, master.firstName);
  set(CognosCol.NATIONAL_PERSONAL_CODE, master.idNumber);
  set(CognosCol.LOCAL_EMPLOYEE_QUALIFICATION, master.jobCode);
  set(CognosCol.HIRING_DATE, master.startDate);
  set(CognosCol.EXIT_DATE, master.endDate);
  set(CognosCol.LOCAL_TYPE_OF_CONTRACT, master.employmentStatus);
  set(
    CognosCol.LOCAL_COST_CENTRE,
    master.globalBudgetCode || master.department
  );
  set(CognosCol.CURRENCY, COGNOS_DEFAULTS.currency);
  set(CognosCol.WAGES_AND_SALARY, salary.amount);
  set(CognosCol.GROSS_MONTHLY_BASE, salary.amount);

  if (extra?.paidHolidayHours != null) {
    set(CognosCol.PAID_HOLIDAY_HOURS, extra.paidHolidayHours);
  }
}
