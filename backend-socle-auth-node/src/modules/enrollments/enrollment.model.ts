import { randomUUID } from 'node:crypto'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export class Enrollment extends Model<
  InferAttributes<Enrollment>,
  InferCreationAttributes<Enrollment>
> {
    declare id: CreationOptional<string>
    declare userId: string
    declare courseId: string
    declare createdAt: CreationOptional<Date>
    declare updatedAt: CreationOptional<Date>

    static initModel(sequelize: Sequelize): typeof Enrollment {
        Enrollment.init(
        {
            id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            allowNull: false,
            primaryKey: true,
            },

            userId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'user_id',
            references: {
                model: 'users',
                key: 'id',
            },
            },

            courseId: {
            type: DataTypes.UUID,
            allowNull: false,
            field: 'course_id',
            references: {
                model: 'courses',
                key: 'id',
            },
            },

            createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'created_at',
            },

            updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
            field: 'updated_at',
            },
        },
        {
            sequelize,
            tableName: 'enrollments',
            modelName: 'Enrollment',
            underscored: true,
            indexes: [
            {
                unique: true,
                name: 'enrollments_user_course_unique',
                fields: ['user_id', 'course_id'],
            },
            ],
            hooks: {
              beforeValidate: (enrollment) => {
                if (!enrollment.id) {
                  enrollment.id = randomUUID()
                }
              },
            },
        },
        )

        return Enrollment
    }

    toSafeJSON() {
        return {
        id: this.id,
        userId: this.userId,
        courseId: this.courseId,
        created_at: this.createdAt,
        updated_at: this.updatedAt,
        }
    }
}