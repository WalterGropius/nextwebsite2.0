import { drillMetadata } from "../meta"

export const metadata = drillMetadata("scale-vr")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
