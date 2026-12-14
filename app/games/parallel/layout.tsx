import { drillMetadata } from "../meta"

export const metadata = drillMetadata("parallel")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
