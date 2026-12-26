import { AreaShell } from "@/components/area-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AreaShell>{children}</AreaShell>;
}
