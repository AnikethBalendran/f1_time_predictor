import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score

def train_lap_time_model(lap_times_csv, pit_stops_csv):

    lap_times = pd.read_csv(lap_times_csv)
    pit_stops = pd.read_csv(pit_stops_csv)
    
    for df in [lap_times, pit_stops]:
        df.columns = df.columns.str.strip().str.lower()
    
    lap_times['lap_time_sec'] = lap_times['milliseconds'] / 1000
    
    pit_stops['pit'] = 1
    lap_times = lap_times.merge(
        pit_stops[['raceid','driverid','lap','pit']],
        on=['raceid','driverid','lap'],
        how='left'
    )
    lap_times['pit'] = lap_times['pit'].fillna(0)
    
    lap_times['tire_age'] = 0
    for (race, driver), group in lap_times.groupby(['raceid','driverid']):
        age = 1
        for idx in group.index:
            lap_times.loc[idx, 'tire_age'] = age
            if lap_times.loc[idx,'pit'] == 1:
                age = 1
            else:
                age += 1
    
    X = lap_times[['tire_age','lap']]
    y = lap_times['lap_time_sec']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    print("Model trained!")
    print("Mean Absolute Error (MAE):", mean_absolute_error(y_test, y_pred))
    print("R2 Score:", r2_score(y_test, y_pred))
    
    return model, lap_times

def simulate_strategy(total_laps, pit_laps, model, pit_time=20):
    """
    Simulate race using a trained lap time model and a list of pit laps.
    
    Args:
        total_laps (int): total number of laps in the race
        pit_laps (list[int]): laps where car will pit
        model: trained RandomForestRegressor
        pit_time (float): time lost for pit stop in seconds (default=20)
    
    Returns:
        total_time (float): predicted total race time in seconds
        lap_times_list (list[float]): predicted lap times per lap
    """
    
    lap_times_list = []
    tire_age = 1
    
    for lap in range(1, total_laps + 1):
        if lap in pit_laps:
            lap_times_list.append(pit_time)
            tire_age = 1  
        else:
            lap_features = pd.DataFrame([[tire_age, lap]], columns=['tire_age','lap'])
            predicted_lap = model.predict(lap_features)[0]
            lap_times_list.append(predicted_lap)
            tire_age += 1
    
    total_time = sum(lap_times_list)
    return total_time, lap_times_list

model, lap_times_df = train_lap_time_model("lap_times.csv", "pit_stops.csv")
    
def main():   
    endSimulation = False
    while not endSimulation:
        pit_laps = []
        total_laps = int(input("Please enter total race laps: "))
        num_stops = int(input("Enter how many pit stops: "))
        for i in range(0,num_stops):
            pit_strat = int(input(("Enter the lap you want to pit on: ")))
            pit_laps.append(pit_strat)
    
        total_time, lap_times_per_lap = simulate_strategy(total_laps, pit_laps, model)
    
        print("\n--- Simulation Results ---")
        print("Total race time (sec):", total_time, "\n")
        for x in range(0, total_laps):
            print("Lap", x ,":", lap_times_per_lap[x])

if __name__ == "__main__":
    main()