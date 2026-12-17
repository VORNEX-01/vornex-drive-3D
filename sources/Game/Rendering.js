import * as THREE from 'three/webgpu'
import { pass, renderOutput } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { Game } from './Game.js'
import { cheapDOF } from './Passes/cheapDOF.js'

export class Rendering
{
    constructor()
    {
        this.game = Game.getInstance()
        this.animationFrameId = null

        if(this.game.debug.active)
        {
            this.debugPanel = this.game.debug.panel.addFolder({
                title: 'Rendering',
                expanded: false,
            })
        }
    }

    start()
    {
        this.setStats()

        this.game.ticker.events.on('tick', () =>
        {
            this.render()
        }, 998)

        this.game.viewport.events.on('change', () =>
        {
            this.resize()
        })

        this.game.quality.startMonitoring()

        this.animationLoop = (elapsedTime) =>
        {
            this.game.ticker.update(elapsedTime)
            this.animationFrameId = requestAnimationFrame(this.animationLoop)
        }

        this.animationFrameId = requestAnimationFrame(this.animationLoop)

        this.visibilityHandler = () =>
        {
            if(document.hidden)
            {
                if(this.animationFrameId !== null)
                    cancelAnimationFrame(this.animationFrameId)

                this.animationFrameId = null
            }
            else if(this.animationFrameId === null)
            {
                this.game.ticker.resetFrameTiming()
                this.animationFrameId = requestAnimationFrame(this.animationLoop)
            }
        }

        document.addEventListener('visibilitychange', this.visibilityHandler, { passive: true })
    }

    configureRenderer()
    {
        this.renderer.setSize(this.game.viewport.width, this.game.viewport.height)
        this.renderer.setPixelRatio(this.game.viewport.pixelRatio)
        this.renderer.sortObjects = false
        this.renderer.domElement.classList.add('experience')
        this.renderer.shadowMap.enabled = this.game.quality.level < 2

        this.renderer.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder)
        this.renderer.setTransparentSort((a, b) => a.renderOrder - b.renderOrder)
    }

    async setRenderer()
    {
        const forceWebGL = new URLSearchParams(location.search).get('renderer') === 'webgl'
            || this.game.quality.isConstrained

        this.rendererMode = forceWebGL ? 'webgl2' : 'webgpu'

        const options = {
            canvas: this.game.canvasElement,
            powerPreference: 'high-performance',
            forceWebGL,
            antialias: this.game.viewport.pixelRatio < 2
        }

        this.renderer = new THREE.WebGPURenderer(options)
        this.configureRenderer()

        try
        {
            await this.renderer.init()
        }
        catch(error)
        {
            if(forceWebGL)
                throw error

            console.warn('[VORNEX] WebGPU initialization failed. Retrying with WebGL2.', error)

            this.renderer.dispose()
            this.rendererMode = 'webgl2'
            this.renderer = new THREE.WebGPURenderer({
                ...options,
                forceWebGL: true
            })

            this.configureRenderer()
            await this.renderer.init()
        }

        if(this.rendererMode === 'webgpu')
        {
            const device = this.renderer.backend?.device

            if(device?.lost?.then)
            {
                device.lost.then((info) =>
                {
                    console.error('[VORNEX] WebGPU device lost. Switching to WebGL2.', info)

                    const fallbackUrl = new URL(window.location.href)
                    fallbackUrl.searchParams.set('renderer', 'webgl')
                    window.location.replace(fallbackUrl.toString())
                })
            }
        }

        if(location.hash.match(/inspector/i))
        {
            const { Inspector } = await import('three/addons/inspector/Inspector.js')
            this.renderer.inspector = new Inspector()
        }

        return this.renderer
    }

    setPostprocessing()
    {
        this.postProcessing = new THREE.RenderPipeline(this.renderer)

        const scenePass = pass(this.game.scene, this.game.view.camera)
        const scenePassColor = scenePass.getTextureNode('output')

        this.bloomPass = bloom(scenePassColor)
        this.bloomPass._nMips = this.game.quality.level === 0 ? 5 : 2
        this.bloomPass.threshold.value = 1
        this.bloomPass.strength.value = 0.25
        this.bloomPass.smoothWidth.value = 1

        this.cheapDOFPass = cheapDOF(renderOutput(scenePass))

        const qualityChange = (level) =>
        {
            this.bloomPass._nMips = level === 0 ? 5 : level === 1 ? 2 : 1
            this.bloomPass.strength.value = level === 2 ? 0 : 0.25
            this.renderer.shadowMap.enabled = level < 2

            if(level === 0)
                this.postProcessing.outputNode = this.cheapDOFPass.add(this.bloomPass)
            else if(level === 1)
                this.postProcessing.outputNode = scenePassColor.add(this.bloomPass)
            else
                this.postProcessing.outputNode = scenePassColor

            this.postProcessing.needsUpdate = true
        }

        qualityChange(this.game.quality.level)
        this.game.quality.events.on('change', qualityChange)

        if(this.game.debug.active)
        {
            const bloomPanel = this.debugPanel.addFolder({
                title: 'Bloom',
                expanded: false,
            })

            bloomPanel.addBinding(this.bloomPass.threshold, 'value', { label: 'threshold', min: 0, max: 2, step: 0.01 })
            bloomPanel.addBinding(this.bloomPass.strength, 'value', { label: 'strength', min: 0, max: 3, step: 0.01 })
            bloomPanel.addBinding(this.bloomPass.radius, 'value', { label: 'radius', min: 0, max: 1, step: 0.01 })
            bloomPanel.addBinding(this.bloomPass.smoothWidth, 'value', { label: 'smoothWidth', min: 0, max: 1, step: 0.01 })

            const blurPanel = this.debugPanel.addFolder({
                title: 'Blur',
                expanded: true,
            })

            blurPanel.addBinding(this.cheapDOFPass.start, 'value', { label: 'start', min: 0, max: 0.5, step: 0.001 })
            blurPanel.addBinding(this.cheapDOFPass.end, 'value', { label: 'end', min: 0, max: 0.5, step: 0.001 })
            blurPanel.addBinding(this.cheapDOFPass.repeats, 'value', { label: 'repeats', min: 1, max: 100, step: 1 })
            blurPanel.addBinding(this.cheapDOFPass.amount, 'value', { label: 'amount', min: 0, max: 0.02, step: 0.0001 })
        }
    }

    setStats()
    {
        if(!location.hash.match(/stats/i))
            return

        this.stats = {}
        this.stats.feed = {}
        this.stats.update = () =>
        {
            this.stats.feed.drawCalls = this.renderer.info.render.drawCalls.toLocaleString()
            this.stats.feed.triangles = this.renderer.info.render.triangles.toLocaleString()
            this.stats.feed.geometries = this.renderer.info.memory.geometries.toLocaleString()
            this.stats.feed.textures = this.renderer.info.memory.textures.toLocaleString()
        }

        this.stats.update()

        if(this.game.debug.active)
        {
            const debugPanel = this.debugPanel.addFolder({
                title: 'Stats',
                expanded: true,
            })

            for(const feedName in this.stats.feed)
                debugPanel.addBinding(this.stats.feed, feedName, { readonly: true })
        }
    }

    resize()
    {
        this.renderer.setSize(this.game.viewport.width, this.game.viewport.height)
        this.renderer.setPixelRatio(this.game.viewport.pixelRatio)
    }

    render()
    {
        if(document.hidden)
            return

        this.postProcessing.render()

        if(this.stats)
            this.stats.update()

        if(this.game.monitoring?.stats)
        {
            this.game.rendering.renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER)
            this.game.monitoring.stats.update()
        }
    }
}
