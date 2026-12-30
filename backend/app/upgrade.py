from .extensions import db


def add_missing_columns():
    """Bring an older database up to date without touching its data.

    New tables come from create_all. This adds new optional columns to existing tables.
    """
    inspector = db.inspect(db.engine)
    with db.engine.begin() as connection:
        for table in db.metadata.sorted_tables:
            existing = {column["name"] for column in inspector.get_columns(table.name)}
            for column in table.columns:
                if column.name in existing:
                    continue
                if not column.nullable:
                    raise RuntimeError(f"{table.name}.{column.name} needs a real migration.")
                kind = column.type.compile(db.engine.dialect)
                connection.exec_driver_sql(
                    f'ALTER TABLE "{table.name}" ADD COLUMN "{column.name}" {kind}'
                )
