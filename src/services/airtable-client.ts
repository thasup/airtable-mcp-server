import Airtable from "airtable";

let airtable: Airtable | null = null;

export function setAirtableToken(token: string) {
  airtable = new Airtable({ apiKey: token });
}

export function getAirtable() {
  if (!airtable) {
    const token = process.env.AIRTABLE_API_TOKEN;
    if (token) {
      setAirtableToken(token);
    } else {
      throw new Error("Airtable API token not configured. Set AIRTABLE_API_TOKEN environment variable.");
    }
  }
  return airtable!;
}
