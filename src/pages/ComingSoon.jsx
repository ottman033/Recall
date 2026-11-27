import { Construction } from 'lucide-react'
import EmptyState from '../components/common/EmptyState'

export default function ComingSoon({ title, stage }) {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">{title}</h1>
      <EmptyState icon={Construction} title="Not built yet" text={stage ? `This page is a placeholder. It is implemented in ${stage}.` : 'This page does not exist.'} />
    </div>
  )
}
