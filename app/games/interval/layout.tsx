import { drillMetadata } from "../meta"

export const metadata = drillMetadata("interval")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
