import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { getTotalPostCount } from '@/lib/content'
import { cn } from '@/lib/tailwind-utils'

export function Info() {
  const totalPost = getTotalPostCount()

  const contentInfoList = [
    {
      title: '文章',
      count: totalPost,
    },
  ]

  return (
    <>
      {/*  头像和信息 */}
      <Card className="p-6">
        <div className="space-y-2">
          <div
            className={cn(
              'w-24 h-24 relative',
              'rounded-full overflow-hidden mx-auto',
            )}
          >
            {/* 头像 */}
            <img
              className={cn(
                'absolute inset-0 h-full w-full object-cover',
                'scale-110 translate-x-[-2px] translate-y-[-3px]',
              )}
              src="/avatar-min.webp"
              alt="avatar"
            />
          </div>
          <h2 className="text-lg text-center font-medium">Rory</h2>
          <div className="flex items-center space-x-4 h-12 w-fit mx-auto">
            {contentInfoList.map((contentInfo, index) => (
              <>
                <div key={contentInfo.title} className="text-center">
                  <div>{contentInfo.count}</div>
                  <div>{contentInfo.title}</div>
                </div>
                {index < contentInfoList.length - 1 && (
                  <Separator orientation="vertical" />
                )}
              </>
            ))}
          </div>
        </div>
      </Card>
      {/* 分类 */}
      {/* 标签 */}
    </>
  )
}
