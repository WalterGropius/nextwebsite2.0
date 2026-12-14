import { drillMetadata } from "../meta"

export const metadata = drillMetadata("kviz")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
