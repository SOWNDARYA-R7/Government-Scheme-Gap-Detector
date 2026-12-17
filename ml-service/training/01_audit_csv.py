
import pandas as pd
from pathlib import Path

# Dataset location
DATA_PATH = Path("dataset/raw/Indian_Government_Scheme_Eligibility_Dataset.csv")

df = pd.read_csv(DATA_PATH)

print("\n========== DATASET OVERVIEW ==========")

print("Total records:", len(df))
print("Total columns:", len(df.columns))

print("\nColumn names:")
print(df.columns.tolist())

print("\nData types:")
print(df.dtypes)

print("\nMissing values:")
print(df.isnull().sum())

print("\nDuplicate records:", df.duplicated().sum())

print("\n========== STATE ANALYSIS ==========")

print(df["State"].value_counts())

# Extract Tamil Nadu records
tn_df = df[
    df["State"].str.strip().str.lower() == "tamil nadu"
].copy()

print("\nTamil Nadu records:", len(tn_df))

print("\nTamil Nadu age statistics:")
print(tn_df["Age"].describe())

print("\nTamil Nadu income statistics:")
print(tn_df["Annual_Income_INR"].describe())

print("\nTamil Nadu scheme distribution:")
print(tn_df["Eligible_Scheme"].value_counts())

# Save Tamil Nadu subset for exploration only
output_path = Path("dataset/interim/tamil_nadu_initial.csv")

tn_df.to_csv(output_path, index=False)

print("\nTamil Nadu exploration data saved:", output_path)
