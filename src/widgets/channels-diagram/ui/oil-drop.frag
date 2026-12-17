precision highp float;
varying vec2 point;
uniform vec2 light;

// A surface of revolution. Work in units of the height, with y pointing down.
// At each height the front surface is the near half of a circle.
float panel(float t, float edge) {
  return 1.0 - smoothstep(edge * .65, edge, abs(t));
}
void main() {
  float x = point.x * .32;
  float y = .5 - .51 * point.y;
  if (y <= 0. || y >= 1.) discard;
  float f = .4 + y * (.9 - y * .53);
  float r = y * f * sqrt(1.-y);
  if (abs(x) > r) discard;
  float z = sqrt(r*r - x*x);
  float dr2 = y*f*((2.-3.*y)*f + 2.*y*(1.-y)*(.9-1.06*y));
  vec3 n = normalize(vec3(x,-.5*dr2,z));
  vec3 v = normalize(vec3(-.12*light,1.));
  vec3 ray = reflect(-v,n);
  vec3 through = refract(-v,n,1./1.47);
  float rim = pow(1. - max(0.,dot(n,v)), 3.);
  vec3 gold = vec3(1.,.573,.20);
  vec3 honey = vec3(1.,.77,.41);
  vec3 cream = vec3(1.,.96,.83);

  // Thin oil transmits amber light, while the deep centre is almost black.
  vec3 transmission = exp(-vec3(7.,12.,21.) * z);
  float focus = length(vec2(x + through.x*.26 - .068, y + through.y*.15 - .8));
  vec3 col = vec3(.052,.042,.038) + gold*transmission*(.7+.27*ray.x);
  col += vec3(.46,.17,.016)*exp(-15.*focus);
  col += gold*pow(max(0.,n.y),3.)*.74;
  col += vec3(.24,.21,.18)*max(0.,-ray.y)*max(0.,-ray.x);

  // Reflections of strip lights, a distant horizon and a warm pool below.
  float az = atan(ray.x,ray.z);
  float key = az + 1.25 - .28*ray.y;
  float softbox = panel(ray.y + .44, .59);
  col += honey*.44*panel(key,.61)*softbox;
  col += cream*panel(key,.20)*softbox*.80;
  col += cream*panel(key + .30,.032)*softbox*.57;
  col += gold*(.65*panel(az-1.74+.14*ray.y,.17) + .75*panel(az-2.22,.065));
  col += honey*panel(az-2.55,.28)*panel(ray.y-.27,.44);
  col += vec3(.32,.40,.49)*panel(az-.27,.99)*panel(ray.y+.83,.44)*.63;
  float pool = length(vec2(ray.x*.68,ray.y-1.));
  col += honey*.9*exp(-7.*pool);
  col += gold*.40*panel(pool-.19,.017);
  float stripe = ray.y + .15*ray.x + .16;
  col += honey*.065*panel(stripe,.065);
  col += honey*.21*panel(stripe+.045,.007);
  col += honey*rim*.53;
  float glint = max(0.,dot(n, normalize(vec3(-.44,-.42,.8)+vec3(light*.1,0.))));
  col += cream*pow(glint,230.);
  float edge = min((r-abs(x))*.84,1.-y);
  gl_FragColor = vec4(col, smoothstep(0.,.0023,edge));
}
