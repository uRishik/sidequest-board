import { useEffect } from 'react'
import { Brand } from '@/components/Brand'
import { Button } from '@/components/Button'
import { Face } from '@/features/cast/Face'
import { useGaze } from '@/features/cast/gaze'
import { changeScene } from '@/lib/curtain'
import { openHome } from '@/lib/url'
import { Stage } from './Stage'

/** Any address that leads nowhere. */
export function Lost() {
  useGaze()
  useEffect(() => {
    document.title = 'Wrong square - Sidequest'
  }, [])

  return (
    <div className="home">
      <header className="home-bar">
        <div className="home-width flex h-18 items-center">
          <Brand />
        </div>
      </header>
      <main>
        <Stage paper="cobalt" className="opening">
          <div className="figure">
            <Face
              mood="surprised"
              look={{
                near: 'yellow',
                far: 'pink',
                hair: 'tomato',
                hairdo: 'curls',
                accent: 'green',
                iris: 'cobalt',
                shirt: 'white',
              }}
            />
          </div>
          <div className="home-width words">
            <h2 className="poster-type text-hero pb-[0.12em] short:text-[52px]">Wrong square</h2>
            <p className="mt-6 max-w-[34ch] text-xl font-medium text-balance text-ink-2 max-lg:text-lg short:mt-3 short:text-md">
              There is nothing at this address. The start is one move away.
            </p>
            <Button
              variant="primary"
              className="mt-8 h-14 short:mt-4 px-7 text-lg"
              onClick={() => void changeScene(openHome)}
            >
              Back to the start
            </Button>
          </div>
        </Stage>
      </main>
    </div>
  )
}
