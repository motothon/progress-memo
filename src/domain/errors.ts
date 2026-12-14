export class DuplicateWbsError extends Error {
  constructor(public readonly wbsNo: string) {
    super(`WBS number already exists: ${wbsNo}`);
    this.name = "DuplicateWbsError";
  }
}