import { drillMetadata } from "../meta"

export const metadata = drillMetadata("angles")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
