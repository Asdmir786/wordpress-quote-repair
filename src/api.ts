export type Mode = "before" | "after";
export type Receipt = { reference: string; to: string; mode?: Mode };
export type Submission = Pick<
  Brief,
  | "name"
  | "email"
  | "company"
  | "notes"
  | "quantity"
  | "product"
  | "length"
  | "width"
  | "height"
  | "finish"
  | "colour"
  | "artwork"
>;
export type Brief = Receipt & {
  history: Array<{
    date: string;
    stage?: string;
    from?: string;
    note?: string;
  }>;
  id: number;
  submitted?: Submission;
  intake?: number;
  firstMode?: Mode;
  submittedAt?: string;
  kind: "Quote" | "General";
  company: string;
  email: string;
  name: string;
  product?: string;
  colour?: string;
  finish?: string;
  quantity?: number;
  length?: number;
  width?: number;
  height?: number;
  artwork?: string;
  notes?: string;
  stage: string;
  date: string;
};
export async function request<T>(data?: unknown, suffix = ""): Promise<T> {
  const res = await fetch(
    "/wp-json/foldform/v1/requests" + suffix,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok) throw new Error(result.message || "Please try again.");
  if (data && "BroadcastChannel" in window) {
    const channel = new BroadcastChannel("foldform-enquiries");
    channel.postMessage("changed");
    channel.close();
  }
  return result;
}
