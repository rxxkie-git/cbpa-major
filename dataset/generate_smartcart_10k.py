import csv
import random
import datetime


COHORTS = [
    # (name, weight, r_mean, r_sd, ch_mean, ch_sd, spend_mean, spend_sd, visits_rng, deals_rng, resp_p)
    ("High Value", 0.25, 13.0, 5.5, 7.8, 1.35, 6200.0, 750.0, (1, 4), (0, 1), 0.45),
    ("Loyal", 0.28, 34.0, 6.8, 5.1, 1.05, 2800.0, 380.0, (4, 7), (1, 2), 0.20),
    ("Volatile", 0.25, 62.0, 8.0, 3.0, 0.75, 1100.0, 190.0, (8, 12), (2, 4), 0.08),
    ("At Risk", 0.22, 102.0, 12.0, 1.1, 0.55, 280.0, 85.0, (13, 18), (4, 6), 0.02),
]


def _clamp_int(val, lo, hi):
    return max(lo, min(hi, int(round(val))))


def _split_spend(total_spend):
    """Distribute total_spend across the 6 product spend columns so they sum exactly."""
    weights = [0.38, 0.08, 0.30, 0.08, 0.06, 0.10]
    noisy = [max(0.01, w * random.uniform(0.85, 1.15)) for w in weights]
    norm = sum(noisy)
    parts = [int(round(total_spend * (w / norm))) for w in noisy]
    parts[0] += total_spend - sum(parts)
    return parts


def generate_data(num_rows=10000, filename='customers_10k.csv'):
    random.seed(42)
    education_levels = ['Basic', 'Graduation', 'Master', 'PhD', '2n Cycle']
    marital_statuses = ['Single', 'Married', 'Divorced', 'Widow', 'Together']

    start_date = datetime.date(2012, 1, 1)
    end_date = datetime.date(2015, 12, 31)
    days_between_dates = (end_date - start_date).days

    cohort_weights = [c[1] for c in COHORTS]

    with open(filename, mode='w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow([
            'ID', 'Year_Birth', 'Education', 'Marital_Status', 'Income', 'Kidhome', 'Teenhome',
            'Dt_Customer', 'Recency', 'MntWines', 'MntFruits', 'MntMeatProducts',
            'MntFishProducts', 'MntSweetProducts', 'MntGoldProds', 'NumDealsPurchases',
            'NumWebPurchases', 'NumCatalogPurchases', 'NumStorePurchases', 'NumWebVisitsMonth',
            'Complain', 'Response', 'Total_Spend', 'Total_Orders', 'Preferred_Channel',
        ])

        for i in range(1, num_rows + 1):
            (
                _,
                _,
                r_mean,
                r_sd,
                ch_mean,
                ch_sd,
                spend_mean,
                spend_sd,
                visits_rng,
                deals_rng,
                resp_p,
            ) = random.choices(COHORTS, weights=cohort_weights, k=1)[0]

            year_birth = random.randint(1955, 1990)
            education = random.choice(education_levels)
            marital_status = random.choice(marital_statuses)
            kidhome = 0 if spend_mean > 4000 else random.randint(0, 2)
            teenhome = 0 if spend_mean > 4000 else random.randint(0, 1)
            dt_customer = (
                start_date + datetime.timedelta(days=random.randrange(days_between_dates))
            ).strftime('%d-%m-%Y')

            recency = _clamp_int(random.gauss(r_mean, r_sd), 1, 165)

            num_web = _clamp_int(random.gauss(ch_mean, ch_sd), 0, 14)
            num_cat = _clamp_int(random.gauss(ch_mean, ch_sd), 0, 14)
            num_store = _clamp_int(random.gauss(ch_mean, ch_sd), 0, 14)
            if num_web + num_cat + num_store == 0:
                num_store = 1
            total_purchases = num_web + num_cat + num_store

            num_deals = random.randint(*deals_rng)
            channels = {"Web": num_web, "Catalog": num_cat, "In-Store": num_store}
            preferred_channel = max(channels, key=channels.get)

            total_spend = _clamp_int(random.gauss(spend_mean, spend_sd), 80, 9500)
            mnt_wines, mnt_fruits, mnt_meat, mnt_fish, mnt_sweet, mnt_gold = _split_spend(total_spend)
            income = _clamp_int(total_spend * random.uniform(16, 20), 18000, 175000)

            num_web_visits_month = random.randint(*visits_rng)
            complain = 1 if random.random() < (0.01 if spend_mean > 2000 else 0.08) else 0
            response = 1 if random.random() < resp_p else 0

            writer.writerow([
                i, year_birth, education, marital_status, income, kidhome, teenhome,
                dt_customer, recency, mnt_wines, mnt_fruits, mnt_meat,
                mnt_fish, mnt_sweet, mnt_gold, num_deals,
                num_web, num_cat, num_store,
                num_web_visits_month, complain, response, total_spend, total_purchases, preferred_channel,
            ])

    print(f"Generated {num_rows} rows in {filename}")


def generate_rfm_data(num_rows, filename, seed=42):
    """Generate RFM-schema dataset (recency, frequency, monetary, avgOrderValue, totalOrders, id)."""
    import uuid

    rng = random.Random(seed)
    cohort_weights = [c[1] for c in COHORTS]

    with open(filename, mode='w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['recency', 'frequency', 'monetary', 'avgOrderValue', 'totalOrders', 'id'])

        for _ in range(num_rows):
            _, _, r_mean, r_sd, ch_mean, ch_sd, spend_mean, spend_sd, _, _, _ = rng.choices(
                COHORTS, weights=cohort_weights, k=1
            )[0]

            recency = _clamp_int(rng.gauss(r_mean, r_sd), 1, 165)
            freq = max(
                1,
                _clamp_int(rng.gauss(ch_mean * 3.0, ch_sd * 1.8), 1, 40),
            )
            monetary = round(max(80.0, rng.gauss(spend_mean, spend_sd)), 2)
            avg_order_value = round(monetary / freq, 2)
            cust_id = str(uuid.UUID(int=rng.getrandbits(128), version=4))

            writer.writerow([recency, freq, monetary, avg_order_value, freq, cust_id])

    print(f"Generated {num_rows} rows in {filename}")


if __name__ == '__main__':
    generate_data()
    generate_rfm_data(50000, 'customers_50k.csv', seed=42)
    generate_rfm_data(100000, 'customers_100k.csv', seed=43)
    generate_rfm_data(200000, 'customers_200k.csv', seed=44)
