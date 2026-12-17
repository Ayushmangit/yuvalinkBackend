import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('incidents', (table) => {
      table.string('severity').notNullable().defaultTo('High')
      table.double('latitude').nullable()
      table.double('longitude').nullable()
      table.timestamp('resolved_at').nullable()
    })

    this.schema.alterTable('users', (table) => {
      table.integer('decline_count').notNullable().defaultTo(0)
      table.double('latitude').nullable()
      table.double('longitude').nullable()
    })

    this.schema.alterTable('task_assignments', (table) => {
      table.string('progress_stage').notNullable().defaultTo('Pending')
      table.text('notes').nullable()
    })
  }

  async down() {
    this.schema.alterTable('incidents', (table) => {
      table.dropColumn('severity')
      table.dropColumn('latitude')
      table.dropColumn('longitude')
      table.dropColumn('resolved_at')
    })

    this.schema.alterTable('users', (table) => {
      table.dropColumn('decline_count')
      table.dropColumn('latitude')
      table.dropColumn('longitude')
    })

    this.schema.alterTable('task_assignments', (table) => {
      table.dropColumn('progress_stage')
      table.dropColumn('notes')
    })
  }
}
