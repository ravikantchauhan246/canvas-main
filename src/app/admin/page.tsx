import { canDemo, configured } from "@/lib/blog/supabase";
import Studio from "./studio";
import "./studio.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portfolio studio", robots: { index: false, follow: false } };

export default function Admin() {
  return <Studio mode={configured ? "connected" : canDemo ? "demo" : "unconfigured"} />;
}
