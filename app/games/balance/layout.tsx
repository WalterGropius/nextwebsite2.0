import { drillMetadata } from "../meta"

export const metadata = drillMetadata("balance")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
