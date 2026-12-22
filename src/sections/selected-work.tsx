import { WorkIndex } from '@/components/common/work-index'
import { featuredProjects } from '@/data/projects'

export function SelectedWork() {
  return <WorkIndex projects={featuredProjects} />
}
