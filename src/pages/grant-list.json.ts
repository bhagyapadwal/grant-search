import { compactList } from "../lib/grants";

export function GET() {
  return Response.json(compactList());
}
