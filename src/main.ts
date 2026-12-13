import Phaser from 'phaser'

new Phaser.Game({
  type: Phaser.CANVAS, parent: 'world',
  width: 1280, height: 720, backgroundColor: '#9daecb',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, parent: document.body },
  scene: { create(this: Phaser.Scene) {
    this.add.rectangle(640, 630, 1280, 180, 0xe6efff)
    this.add.text(640, 360, 'NORTH EXPD', { fontSize: '42px', color: '#283451' }).setOrigin(0.5)
  } }
})
