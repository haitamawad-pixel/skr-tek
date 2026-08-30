declare module "xlsx-populate" {
  export interface Sheet {
    cell(row: number, column: number): Cell;
  }

  export interface Cell {
    value(value?: unknown): unknown;
  }

  export interface Workbook {
    sheet(index: number): Sheet;
    outputAsync(options?: { password?: string }): Promise<Buffer>;
    toFileAsync(path: string): Promise<void>;
  }

  const XlsxPopulate: {
    fromFileAsync(path: string): Promise<Workbook>;
    fromBlankAsync(): Promise<Workbook>;
  };

  export default XlsxPopulate;
}
