import { drillMetadata } from "../meta"

export const metadata = drillMetadata("divide")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
