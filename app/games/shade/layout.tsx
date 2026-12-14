import { drillMetadata } from "../meta"

export const metadata = drillMetadata("shade")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
