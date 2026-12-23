/** Documents that several tests read. */
export const ROADS_32 = `<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="urn:app" xmlns:xlink="http://www.w3.org/1999/xlink" numberMatched="2" numberReturned="2">
  <wfs:member>
    <app:Road gml:id="r1">
      <gml:name>Main</gml:name>
      <gml:boundedBy><gml:Envelope srsName="EPSG:4326"><gml:lowerCorner>1 2</gml:lowerCorner><gml:upperCorner>3 4</gml:upperCorner></gml:Envelope></gml:boundedBy>
      <app:lanes uom="1">2</app:lanes>
      <app:line><gml:LineString gml:id="g1"><gml:posList>1 2 3 4</gml:posList></gml:LineString></app:line>
      <app:owner><app:Person gml:id="p1"><app:name>Ann</app:name></app:Person></app:owner>
      <app:details><app:surface>asphalt</app:surface></app:details>
    </app:Road>
  </wfs:member>
  <wfs:member xlink:href="http://example.com/r2"/>
</wfs:FeatureCollection>`;

export const ROAD_2 = `<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="http://www.opengis.net/gml" xmlns:app="urn:app">
  <gml:boundedBy><gml:Box><gml:coordinates>0,0 1,1</gml:coordinates></gml:Box></gml:boundedBy>
  <gml:featureMember><app:Road fid="r1"><app:at><gml:Point><gml:coordinates>1,2</gml:coordinates></gml:Point></app:at></app:Road></gml:featureMember>
</wfs:FeatureCollection>`;

export const GEOMETRY_31 =
  '<gml:Point xmlns:gml="http://www.opengis.net/gml"><gml:pos>1 2</gml:pos></gml:Point>';

/** WFS 2.0 has a `boundedBy` of its own. */
export const BOUNDED_WFS_20 = `<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:app="urn:app" numberMatched="1" numberReturned="1">
  <wfs:boundedBy><gml:Envelope srsName="urn:ogc:def:crs:EPSG::4326"><gml:lowerCorner>50 8</gml:lowerCorner><gml:upperCorner>51 9</gml:upperCorner></gml:Envelope></wfs:boundedBy>
  <wfs:member><app:Road gml:id="r1"><app:at><gml:Point gml:id="p1"><gml:pos>50 8</gml:pos></gml:Point></app:at></app:Road></wfs:member>
</wfs:FeatureCollection>`;
