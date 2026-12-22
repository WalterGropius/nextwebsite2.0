import { drillMetadata } from "../meta"

export const metadata = drillMetadata("hueshift")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
