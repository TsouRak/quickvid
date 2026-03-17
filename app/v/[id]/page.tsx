import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import ViewerClient from './ViewerClient'

interface Props {
  params: { id: string }
}

export async function generateMetadata({ params }: Props) {
  return {
    title: `Watch · Quickvid by Vohitra`,
    description: 'Watch this video recorded with Quickvid by Vohitra.',
  }
}

export default function ViewerPage({ params }: Props) {
  const { id } = params

  // Validate id is a UUID-like string to avoid bad requests
  if (!/^[0-9a-f-]{36}$/.test(id)) {
    notFound()
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data } = supabase.storage.from('videos').getPublicUrl(`${id}.webm`)
  const videoUrl = data.publicUrl

  return <ViewerClient videoUrl={videoUrl} />
}
