import { drillMetadata } from "../meta"

export const metadata = drillMetadata("proportion")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
