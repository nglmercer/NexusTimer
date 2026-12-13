import type { Metadata } from 'next'
import { getMessages, getTranslations } from 'next-intl/server'
import { localizedPageMetadata } from '@/shared/config/i18n/pageMetadata'
import { landingMessages } from '@/shared/config/i18n/messageScopes'
import { MessagesScope } from '@/shared/ui/messages-scope/MessagesScope'
import { timerPreviewData } from '@/widgets/landing/lib/timerPreview'
import TimerPreview from '@/widgets/landing/ui/TimerPreview'
import LandingShell from '@/widgets/landing/ui/LandingShell'
import FrameFooter from '@/widgets/landing/ui/FrameFooter'
import FaqJsonLd from '@/widgets/landing/ui/FaqJsonLd'

export function generateMetadata(): Promise<Metadata> {
  return localizedPageMetadata('home', '/')
}

export default async function Page() {
  const [messages, t] = await Promise.all([getMessages(), getTranslations()])

  return (
    <MessagesScope messages={landingMessages(messages)}>
      <FaqJsonLd />
      <LandingShell preview={<TimerPreview {...timerPreviewData(t)} />} footer={<FrameFooter />} />
    </MessagesScope>
  )
}
