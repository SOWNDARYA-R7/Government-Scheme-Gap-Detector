
import pandas as pd
import pyreadstat
from pathlib import Path

DATA_PATH = Path("dataset/raw/LASI_Wave1.sav")

if not DATA_PATH.exists():
    raise FileNotFoundError(
        "LASI file not found. Download it after approval "
        "and place it inside dataset/raw/"
    )

# Read SPSS dataset and variable metadata
df, metadata = pyreadstat.read_sav(
    str(DATA_PATH),
    apply_value_formats=False
)

print("\n========== LASI DATASET OVERVIEW ==========")

print("Total records:", len(df))
print("Total columns:", len(df.columns))

print("\n========== VARIABLE NAMES ==========")

for column in df.columns:
    label = metadata.column_names_to_labels.get(
        column, "No label available"
    )

    print(f"{column} : {label}")

print("\n========== POSSIBLE RELEVANT VARIABLES ==========")

keywords = [
    "state",
    "age",
    "income",
    "pension",
    "social security",
    "employment",
    "work",
    "retirement",
    "welfare",
    "scheme",
    "benefit",
    "bpl"
]

for column in df.columns:
    label = metadata.column_names_to_labels.get(
        column, ""
    )

    search_text = f"{column} {label}".lower()

    if any(word in search_text for word in keywords):
        print(f"{column} : {label}")

print("\n========== DATASET MISSING VALUES ==========")

print(df.isnull().sum().sort_values(ascending=False).head(30))

print("\nLASI metadata inspection completed.")
