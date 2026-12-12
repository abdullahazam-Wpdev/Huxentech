import { handleContact } from "@/lib/contact/handler";

// Lead submissions from the contact and free-audit forms (both languages). See lib/contact/handler.ts.
export async function POST(request: Request) {
  return handleContact(request);
}
