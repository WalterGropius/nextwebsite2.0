import { drillMetadata } from "../meta"

export const metadata = drillMetadata("line")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
