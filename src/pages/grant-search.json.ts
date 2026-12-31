import { searchText } from "../lib/grants";

export function GET() {
  return Response.json(searchText());
}
