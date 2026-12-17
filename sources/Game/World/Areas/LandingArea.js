import * as THREE from 'three/webgpu'
import { color, float, Fn, instancedArray, mix, normalWorld, positionGeometry, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { Inputs } from '../../Inputs/Inputs.js'
import { InteractivePoints } from '../../InteractivePoints.js'
import { Area } from './Area.js'
import gsap from 'gsap'
import { MeshDefaultMaterial } from '../../Materials/MeshDefaultMaterial.js'
import { TextCanvas } from '../../TextCanvas.js'

export class LandingArea extends Area
{
    constructor(model)
    {
        super(model)

        this.localTime = uniform(0)

        this.setLetters()
        this.setKiosk()
        this.setControls()
        this.setBonfire()
        this.setAchievement()
    }

    setLetters()
    {
        const references = this.references.items.get('letters') || []

        if(!references.length)
            return

        const worldBounds = new THREE.Box3()

        for(const reference of references)
        {
            reference.updateWorldMatrix(true, false)
            worldBounds.expandByObject(reference)

            const physical = reference.userData.object?.physical

            if(physical?.rigidBody?.setEnabled)
                physical.rigidBody.setEnabled(false)

            if(physical?.colliders)
            {
                for(const collider of physical.colliders)
                    collider.setEnabled?.(false)
            }

            reference.visible = false
        }

        const center = worldBounds.getCenter(new THREE.Vector3())
        const orientation = references[0].getWorldQuaternion(new THREE.Quaternion())
        const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(orientation)
        const yAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(orientation)
        const zAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(orientation)

        let minX = Infinity
        let maxX = -Infinity
        let minY = Infinity
        let maxY = -Infinity

        for(const x of [ worldBounds.min.x, worldBounds.max.x ])
        for(const y of [ worldBounds.min.y, worldBounds.max.y ])
        for(const z of [ worldBounds.min.z, worldBounds.max.z ])
        {
            const point = new THREE.Vector3(x, y, z).sub(center)
            const projectedX = point.dot(xAxis)
            const projectedY = point.dot(yAxis)

            minX = Math.min(minX, projectedX)
            maxX = Math.max(maxX, projectedX)
            minY = Math.min(minY, projectedY)
            maxY = Math.max(maxY, projectedY)
        }

        const projectedWidth = Math.max(1, maxX - minX)
        const projectedHeight = Math.max(1, maxY - minY)
        const panelWidth = Math.max(Math.min(projectedWidth * 0.78, 13), projectedHeight * 3.2, 8.5)
        const panelHeight = Math.max(projectedHeight * 0.95, 2.5)
        const panelDepth = 0.16

        const sign = new THREE.Group()
        sign.position.copy(center)
        sign.position.addScaledVector(yAxis, panelHeight * 1.45)
        sign.scale.setScalar(0.38)
        sign.quaternion.copy(orientation)

        const border = new THREE.Mesh(
            new THREE.BoxGeometry(panelWidth + 0.12, panelHeight + 0.12, panelDepth),
            new THREE.MeshBasicNodeMaterial({ color: 0x7555dc })
        )
        border.position.z = -0.025
        sign.add(border)

        const panel = new THREE.Mesh(
            new THREE.BoxGeometry(panelWidth, panelHeight, panelDepth),
            new THREE.MeshStandardNodeMaterial({
                color: 0x120e1e,
                roughness: 0.38,
                metalness: 0.28,
                emissive: 0x180d2b,
                emissiveIntensity: 0.35
            })
        )
        sign.add(panel)

        const mainCanvas = new TextCanvas(
            'Pally-Bold',
            700,
            panelHeight * 0.52,
            panelWidth * 0.9,
            panelHeight * 0.58,
            160,
            'center',
            panelHeight * 0.58
        )
        mainCanvas.updateText('VORNEX')

        const mainMaterial = new THREE.MeshBasicNodeMaterial({
            transparent: true,
            side: THREE.DoubleSide
        })
        mainMaterial.outputNode = Fn(() =>
        {
            const mask = texture(mainCanvas.texture, vec2(uv().x, uv().y.oneMinus())).r
            mask.lessThan(0.5).discard()

            const gradient = mix(color(0xa78bfa), color(0x67e8f9), uv().x)
            return vec4(gradient, 1)
        })()

        const mainText = new THREE.Mesh(
            new THREE.PlaneGeometry(panelWidth * 0.9, panelHeight * 0.58),
            mainMaterial
        )
        mainText.position.set(0, panelHeight * 0.12, panelDepth / 2 + 0.015)
        mainText.renderOrder = 2
        sign.add(mainText)

        const subtitleCanvas = new TextCanvas(
            'Pally-Medium',
            500,
            panelHeight * 0.14,
            panelWidth * 0.9,
            panelHeight * 0.22,
            160,
            'center',
            panelHeight * 0.18
        )
        subtitleCanvas.updateText('DIGITAL PLAYGROUND')

        const subtitleMaterial = new THREE.MeshBasicNodeMaterial({
            transparent: true,
            side: THREE.DoubleSide
        })
        subtitleMaterial.outputNode = Fn(() =>
        {
            const mask = texture(subtitleCanvas.texture, vec2(uv().x, uv().y.oneMinus())).r
            mask.lessThan(0.5).discard()
            return vec4(color(0xc4b5fd), 0.92)
        })()

        const subtitle = new THREE.Mesh(
            new THREE.PlaneGeometry(panelWidth * 0.9, panelHeight * 0.22),
            subtitleMaterial
        )
        subtitle.position.set(0, -panelHeight * 0.28, panelDepth / 2 + 0.018)
        subtitle.renderOrder = 3
        sign.add(subtitle)

        sign.traverse((object) =>
        {
            if(object.isMesh)
            {
                object.castShadow = true
                object.receiveShadow = true
            }
        })

        this.game.scene.add(sign)
        this.vornexSign = sign
    }
    setKiosk()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('kioskInteractivePoint')[0].position,
            'Map',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.modals.open('map')
                // interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // this.game.map.items.get('map').events.on('close', () =>
        // {
        //     interactivePoint.show()
        // })
    }

    setControls()
    {
        // Interactive point
        const interactivePoint = this.game.interactivePoints.create(
            this.references.items.get('controlsInteractivePoint')[0].position,
            'Controls',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.inputs.interactiveButtons.clearItems()
                this.game.menu.open('controls')
                interactivePoint.hide()
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )

        // Menu instance
        const menuInstance = this.game.menu.items.get('controls')

        menuInstance.events.on('close', () =>
        {
            interactivePoint.show()
        })

        menuInstance.events.on('open', () =>
        {
            if(this.game.inputs.mode === Inputs.MODE_GAMEPAD)
                menuInstance.tabs.goTo('gamepad')
            else if(this.game.inputs.mode === Inputs.MODE_MOUSEKEYBOARD)
                menuInstance.tabs.goTo('mouse-keyboard')
            else if(this.game.inputs.mode === Inputs.MODE_TOUCH)
                menuInstance.tabs.goTo('touch')
        })
    }

    setBonfire()
    {
        const position = this.references.items.get('bonfireHashes')[0].position

        // Particles
        let particles = null
        {
            const emissiveMaterial = this.game.materials.getFromName('emissiveOrangeRadialGradient')
    
            const count = 30
            const elevation = uniform(5)
            const positions = new Float32Array(count * 3)
            const scales = new Float32Array(count)
    
    
            for(let i = 0; i < count; i++)
            {
                const i3 = i * 3
    
                const angle = Math.PI * 2 * Math.random()
                const radius = Math.pow(Math.random(), 1.5) * 1
                positions[i3 + 0] = Math.cos(angle) * radius
                positions[i3 + 1] = Math.random()
                positions[i3 + 2] = Math.sin(angle) * radius
    
                scales[i] = 0.02 + Math.random() * 0.06
            }
            
            const positionAttribute = instancedArray(positions, 'vec3').toAttribute()
            const scaleAttribute = instancedArray(scales, 'float').toAttribute()
    
            const material = new THREE.SpriteNodeMaterial()
            material.outputNode = emissiveMaterial.outputNode
    
            const progress = float(0).toVar()
    
            material.positionNode = Fn(() =>
            {
                const newPosition = positionAttribute.toVar()
                progress.assign(newPosition.y.add(this.localTime.mul(newPosition.y)).fract())
    
                newPosition.y.assign(progress.mul(elevation))
                newPosition.xz.addAssign(this.game.wind.direction.mul(progress))
    
                const progressHide = step(0.8, progress).mul(100)
                newPosition.y.addAssign(progressHide)
                
                return newPosition
            })()
            material.scaleNode = Fn(() =>
            {
                const progressScale = progress.remapClamp(0.5, 1, 1, 0)
                return scaleAttribute.mul(progressScale)
            })()
    
            const geometry = new THREE.CircleGeometry(0.5, 8)
    
            particles = new THREE.Mesh(geometry, material)
            particles.visible = false
            particles.position.copy(position)
            particles.count = count
            this.game.scene.add(particles)
        }

        // Hashes
        {
            const alphaNode = Fn(() =>
            {
                const baseUv = uv(1)
                const distanceToCenter = baseUv.sub(0.5).length()
    
                const voronoi = texture(
                    this.game.noises.voronoi,
                    baseUv
                ).g
    
                voronoi.subAssign(distanceToCenter.remap(0, 0.5, 0.3, 0))
    
                return voronoi
            })()
    
            const material = new MeshDefaultMaterial({
                colorNode: color(0x6F6A87),
                alphaNode: alphaNode,
                hasWater: false,
                hasLightBounce: false
            })
    
            const mesh = this.references.items.get('bonfireHashes')[0]
            mesh.material = material
        }

        // Burn
        const burn = this.references.items.get('bonfireBurn')[0]
        burn.visible = false

        // Interactive point
        this.game.interactivePoints.create(
            this.references.items.get('bonfireInteractivePoint')[0].position,
            'Res(e)t',
            InteractivePoints.ALIGN_RIGHT,
            InteractivePoints.STATE_CONCEALED,
            () =>
            {
                this.game.reset()

                gsap.delayedCall(2, () =>
                {
                    // Bonfire
                    particles.visible = true
                    burn.visible = true
                    this.game.ticker.wait(2, () =>
                    {
                        particles.geometry.boundingSphere.center.y = 2
                        particles.geometry.boundingSphere.radius = 2
                    })

                    // Sound
                    this.game.audio.groups.get('campfire').items[0].positions.push(position)
                })
            },
            () =>
            {
                this.game.inputs.interactiveButtons.addItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            },
            () =>
            {
                this.game.inputs.interactiveButtons.removeItems(['interact'])
            }
        )
    }

    setAchievement()
    {
        this.events.on('boundingIn', () =>
        {
            this.game.achievements.setProgress('areas', 'landing')
        })
        this.events.on('boundingOut', () =>
        {
            this.game.achievements.setProgress('landingLeave', 1)
        })
    }

    update()
    {
        this.localTime.value += this.game.ticker.deltaScaled * 0.1
    }
}