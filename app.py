"""
Flask API for F1 lap time predictor. Uses existing F1Data model and simulate_strategy.
"""
import os
from flask import Flask, request, jsonify, send_from_directory

# Import after we are in project root so CSV paths resolve
from F1Data import model, simulate_strategy

app = Flask(__name__, static_folder="frontend", static_url_path="")

@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")

@app.route("/api/simulate", methods=["POST"])
def simulate():
    try:
        data = request.get_json() or {}
        total_laps = int(data.get("total_laps"))
        pit_laps = list(map(int, data.get("pit_laps", [])))
        pit_time = float(data.get("pit_time", 20))
        if total_laps < 1 or total_laps > 500:
            return jsonify({"error": "total_laps must be between 1 and 500"}), 400
        total_time_sec, lap_times_list = simulate_strategy(total_laps, pit_laps, model, pit_time=pit_time)
        return jsonify({
            "total_time_sec": round(total_time_sec, 2),
            "lap_times": [round(t, 2) for t in lap_times_list],
        })
    except (ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    import webbrowser
    from threading import Timer

    def open_browser():
        webbrowser.open("http://127.0.0.1:5000/")

    Timer(1.5, open_browser).start()  # open after server is ready
    print("Opening http://127.0.0.1:5000/ in your browser...")
    app.run(debug=True, port=5000)
