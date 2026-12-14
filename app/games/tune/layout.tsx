import { drillMetadata } from "../meta"

export const metadata = drillMetadata("tune")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
