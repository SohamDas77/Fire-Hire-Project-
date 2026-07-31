# Flask app entry point

from flask import Flask

app = Flask(__name__)

@app.route('/')
def home():
    return "Fair Hire backend is running"

if __name__ == '__main__':
    app.run(debug=True)
