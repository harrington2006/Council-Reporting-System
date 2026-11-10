# Flask Example

From [GeeksForGeeks](https://www.geeksforgeeks.org/python/templating-with-jinja2-in-flask/).

## How to use:

1. Create a virtual environment:

   ```sh
   $ python3 -m venv .venv
   ```

2. Enable the virtual environment:

   ```sh
   # macOS / Linux
   $ source .venv/bin/activate
   ```

   ```powershell
   # Windows
   > .venv\Scripts\activate
   ```

> Still unsure how to use a virtual environment? Click [here](https://www.w3schools.com/python/python_virtualenv.asp).

3. Install requirements to your virtual environment:

   ```sh
   $ pip install -r requirements.txt
   ```

4. Run the example flask script:

   ```sh
   $ python main.py
   ```

5. Visit [127.0.0.1:8080](http://127.0.0.1:8080) in your browser.

> Please make sure you don't accidentally commit the `.venv` folder into the git repository because it contains a portable installation of Python and all of its binaries which will be very harmful to our repository.
