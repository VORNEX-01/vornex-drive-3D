import { uniform } from 'three/tsl'
import { Events } from './Events.js'
import { Game } from './Game.js'

export class Ticker
{
    constructor()
    {
        this.game = Game.getInstance()

        this.elapsed = 0
        this.delta = 1 / 60
        this.rawDelta = 1 / 60
        this.maxDelta = 1 / 30
        this.scale = 2
        this.deltaScaled = this.delta * this.scale
        this.elapsedScaled = 0
        this.waits = []
        this.lastDeltas = []
        this.rawDeltas = []
        this.deltaAverage = 1 / 60
        this.rawDeltaAverage = 1 / 60
        this.skipNextDelta = false

        this.elapsedUniform = uniform(this.elapsed)
        this.deltaUniform = uniform(this.delta)
        this.elapsedScaledUniform = uniform(this.elapsedScaled)
        this.deltaScaledUniform = uniform(this.deltaScaled)

        this.events = new Events()
    }

    update(elapsed)
    {
        const elapsedSeconds = elapsed / 1000
        const measuredDelta = Math.max(0, elapsedSeconds - this.elapsed)

        this.rawDelta = this.skipNextDelta ? 1 / 60 : measuredDelta
        this.skipNextDelta = false

        this.delta = Math.min(this.rawDelta, this.maxDelta)
        this.elapsed = elapsedSeconds
        this.deltaScaled = this.delta * this.scale
        this.elapsedScaled += this.deltaScaled

        this.lastDeltas.unshift(this.delta)
        this.rawDeltas.unshift(this.rawDelta)

        if(this.lastDeltas.length > 30)
            this.lastDeltas.length = 30

        if(this.rawDeltas.length > 30)
            this.rawDeltas.length = 30

        this.deltaAverage = this.lastDeltas.reduce((total, value) => total + value, 0) / this.lastDeltas.length
        this.rawDeltaAverage = this.rawDeltas.reduce((total, value) => total + value, 0) / this.rawDeltas.length

        this.elapsedUniform.value = this.elapsed
        this.deltaUniform.value = this.delta
        this.elapsedScaledUniform.value = this.elapsedScaled
        this.deltaScaledUniform.value = this.deltaScaled

        for(let i = 0; i < this.waits.length; i++)
        {
            const wait = this.waits[i]
            wait[0]--

            if(wait[0] === 0)
            {
                wait[1]()
                this.waits.splice(i, 1)
                i--
            }
        }

        this.events.trigger('tick')
    }

    resetFrameTiming()
    {
        this.rawDeltas.length = 0
        this.rawDeltaAverage = 1 / 60
        this.skipNextDelta = true
    }

    wait(frames, callback)
    {
        this.waits.push([ frames, callback ])
    }
}
