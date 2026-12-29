# Getting Started

A ten-minute tour of NexaMap with the sample data.

## 1. Install and get the sample data

Install NexaMap from the
[releases page](https://github.com/vkondepati/nexamap/releases) (see
[INSTALLATION.md](INSTALLATION.md)). Then download
[cities-wgs84.geojson](https://github.com/vkondepati/nexamap/raw/main/samples/cities-wgs84.geojson),
which holds three cities in France.

## 2. Open the file

Choose **Connect → Open File**, then **Browse...** and pick
`cities-wgs84.geojson`. Leave the coordinate system as it is and choose **OK**.
The map zooms to the three points.

![The Open Spatial File dialog](images/open-file.png)

## 3. Label and style the points

- Right-click the layer in the list on the left, choose **Set Label Field**,
  select `NAME` and choose **Apply**.
- Click the coloured symbol next to the layer's name to change its colour, size
  and shape. Choose **Apply** to see the result.

![Changing the symbols of a layer](images/symbology.png)

## 4. Draw buffers

Choose **Analysis → Buffer**, enter `60`, select **Kilometers** and choose
**Run Buffer**. NexaMap adds a new layer with a circle around each city.

![Cities with 60 km buffers](images/map.png)

## 5. Look at the attributes

Select the cities layer in the list, then choose **Edit → Open Attributes**. To
change a value, choose **Edit → Start Editing** first, edit the table, and choose
**Edit → Save Edits**. This changes the file you opened.

![The attribute table](images/attributes.png)

## 6. Save your work

Choose **Save Project** in the **File** menu (**Project** menu in the web app). The
`.nexamap` file holds the layers with their data, colours and labels, so you can
send it to someone else.

Next: the [user guide](USAGE.md) covers every tool, and
[SUPPORTED_FORMATS.md](SUPPORTED_FORMATS.md) lists the data you can open.
