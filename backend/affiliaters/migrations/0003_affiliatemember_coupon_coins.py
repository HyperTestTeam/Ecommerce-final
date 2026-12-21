from django.db import migrations, models


def ensure_coupon_coins_column(apps, schema_editor):
    table_name = "affiliaters_affiliatemember"
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        existing_columns = {
            col.name
            for col in connection.introspection.get_table_description(cursor, table_name)
        }

    if "coupon_coins" in existing_columns:
        if connection.vendor == "mysql":
            with connection.cursor() as cursor:
                cursor.execute(
                    "ALTER TABLE affiliaters_affiliatemember "
                    "MODIFY COLUMN coupon_coins BIGINT UNSIGNED NOT NULL DEFAULT 0"
                )
        return

    affiliate_member_model = apps.get_model("affiliaters", "AffiliateMember")
    field = models.PositiveBigIntegerField(default=0)
    field.set_attributes_from_name("coupon_coins")
    schema_editor.add_field(affiliate_member_model, field)


class Migration(migrations.Migration):

    dependencies = [
        ("affiliaters", "0002_affiliatemember_role"),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[
                migrations.RunPython(
                    ensure_coupon_coins_column,
                    migrations.RunPython.noop,
                ),
            ],
            state_operations=[
                migrations.AddField(
                    model_name="affiliatemember",
                    name="coupon_coins",
                    field=models.PositiveBigIntegerField(default=0),
                ),
            ],
        ),
    ]
