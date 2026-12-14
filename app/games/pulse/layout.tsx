import { drillMetadata } from "../meta"

export const metadata = drillMetadata("pulse")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
