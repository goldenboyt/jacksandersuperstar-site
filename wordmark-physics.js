// Coordinates are CSS pixels, velocities are px/ms, angular velocity is radians/ms.
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const cross = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);

// Sample once per font/character. A convex outline rounds off the empty
// corners around e.g. the s and ® without letting other pieces catch in holes.
export function outline(points) {
  points.sort((a,b) => a.x-b.x || a.y-b.y);
  function half(list) {
    const result = [];
    for (const p of list) {
      while (result.length>1 && cross(result.at(-2),result.at(-1),p)<=0) result.pop();
      result.push(p);
    }
    result.pop();
    return result;
  }
  const hull = half(points).concat(half(points.reverse()));
  while (hull.length>12) {
    let best=Infinity, remove=0;
    hull.forEach((p,i) => {
      const a=hull[(i+hull.length-1)%hull.length], b=hull[(i+1)%hull.length];
      const distance=cross(a,p,b)/Math.hypot(b.x-a.x,b.y-a.y);
      if (distance<best) { best=distance; remove=i; }
    });
    hull.splice(remove,1);
  }
  return hull;
}

export function transform(body) {
  const c=Math.cos(body.angle), s=Math.sin(body.angle);
  body.left=body.top=Infinity;
  body.right=body.bottom=-Infinity;
  for (const part of body.parts) {
    part.left=part.top=Infinity;
    part.right=part.bottom=-Infinity;
    for (const p of part.points) {
      p.x=body.x+c*p.u-s*p.v;
      p.y=body.y+s*p.u+c*p.v;
      part.left=Math.min(part.left,p.x); part.right=Math.max(part.right,p.x);
      part.top=Math.min(part.top,p.y); part.bottom=Math.max(part.bottom,p.y);
    }
    body.left=Math.min(body.left,part.left); body.right=Math.max(body.right,part.right);
    body.top=Math.min(body.top,part.top); body.bottom=Math.max(body.bottom,part.bottom);
  }
}

function translate(body,dx,dy) {
  if (!dx && !dy) return;
  body.x+=dx; body.y+=dy;
  for (const part of [body,...body.parts]) {
    part.left+=dx; part.right+=dx; part.top+=dy; part.bottom+=dy;
    if (part!==body) for (const p of part.points) { p.x+=dx; p.y+=dy; }
  }
}

export function contain(body,v) {
  const dx=Math.max(v.left-body.left,Math.min(0,v.right-body.right));
  const dy=Math.max(v.top-body.top,Math.min(0,v.bottom-body.bottom));
  translate(body,dx,dy);
}

function intersects(a,b) {
  return a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;
}

function contact(a,b) {
  let depth=Infinity,nx,ny;
  for (const part of [a,b]) {
    let last=part.points.at(-1);
    for (const p of part.points) {
      const dx=p.x-last.x,dy=p.y-last.y, len=Math.hypot(dx,dy);
      last=p;
      const x=dy/len,y=-dx/len;
      let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity;
      for (const q of a.points) {
        const d=q.x*x+q.y*y;
        minA=Math.min(minA,d); maxA=Math.max(maxA,d);
      }
      for (const q of b.points) {
        const d=q.x*x+q.y*y;
        minB=Math.min(minB,d); maxB=Math.max(maxB,d);
      }
      const forward=maxA-minB, back=maxB-minA;
      if (forward<=0 || back<=0) return null;
      if (Math.min(forward,back)<depth) {
        depth=Math.min(forward,back);
        nx=forward<back ? x : -x;
        ny=forward<back ? y : -y;
      }
    }
  }
  // Average only the overlapping part of two contact faces. Using the
  // midpoint of a whole edge would put the torque in the wrong place.
  function face(part,sign) {
    let d=-Infinity,lo=Infinity,hi=-Infinity;
    for (const p of part.points) d=Math.max(d,sign*(nx*p.x+ny*p.y));
    for (const p of part.points) if (sign*(nx*p.x+ny*p.y)>d-.35) {
      const t=nx*p.y-ny*p.x;
      lo=Math.min(lo,t); hi=Math.max(hi,t);
    }
    return {d:d*sign,lo,hi};
  }
  const u=face(a,1),v=face(b,-1),d=(u.d+v.d)/2;
  const t=(Math.max(u.lo,v.lo)+Math.min(u.hi,v.hi))/2;
  return {nx,ny,depth,x:nx*d-ny*t,y:ny*d+nx*t};
}

const wall={x:0,y:0,vx:0,vy:0,omega:0,im:0,ii:0};
function collide(a,b,x,y,nx,ny) {
  const ax=x-a.x,ay=y-a.y,bx=x-b.x,by=y-b.y;
  const va=ax*ny-ay*nx,vb=bx*ny-by*nx;
  const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny+a.omega*va-b.omega*vb;
  if (speed<=0) return;
  const mass=a.im+b.im;
  const bounce=speed<.11 ? 0 : b===wall ? .42 : .23;
  const impulse=(1+bounce)*speed/(mass+va*va*a.ii+vb*vb*b.ii);
  a.vx-=nx*impulse*a.im; a.vy-=ny*impulse*a.im; a.omega-=va*impulse*a.ii;
  b.vx+=nx*impulse*b.im; b.vy+=ny*impulse*b.im; b.omega+=vb*impulse*b.ii;
  const ta=ax*nx+ay*ny,tb=bx*nx+by*ny;
  const slip=(a.vy-b.vy)*nx-(a.vx-b.vx)*ny+a.omega*ta-b.omega*tb;
  const friction=clamp(slip/(mass+ta*ta*a.ii+tb*tb*b.ii),-.38*impulse,.38*impulse);
  a.vx+=ny*friction*a.im; a.vy-=nx*friction*a.im; a.omega-=ta*friction*a.ii;
  b.vx-=ny*friction*b.im; b.vy+=nx*friction*b.im; b.omega+=tb*friction*b.ii;
  a.impact=Math.max(a.impact,speed);
  if (b!==wall) b.impact=Math.max(b.impact,speed);
}

function boundary(a,v) {
  contain(a,v);
  if (!a.im) return;
  // For a level landing distribute the impulse through the center of mass.
  // Hitting each end in sequence would kick the first end up harder.
  function edge(nx,ny,limit) {
    let first,last,lo=Infinity,hi=-Infinity;
    for (const part of a.parts) for (const p of part.points) {
      if (p.x*nx+p.y*ny<limit-.24) continue;
      const t=p.y*nx-p.x*ny;
      if(t<lo){lo=t;first=p}
      if(t>hi){hi=t;last=p}
    }
    const center=a.y*nx-a.x*ny;
    if (lo<=center && center<=hi && Math.abs(a.omega)*(hi-lo)<.01) {
      collide(a,wall,nx*limit-ny*center,ny*limit+nx*center,nx,ny);
      return;
    }
    if (first) collide(a,wall,first.x,first.y,nx,ny);
    if (last && last!==first) collide(a,wall,last.x,last.y,nx,ny);
  }
  if (a.left<=v.left+.2) edge(-1,0,-v.left);
  if (a.right>=v.right-.2) edge(1,0,v.right);
  if (a.top<=v.top+.2) edge(0,-1,-v.top);
  if (a.bottom>=v.bottom-.2) edge(0,1,v.bottom);
}

export function solve(bodies,v) {
  for (let pass=0;pass<6;pass++) {
    for (let i=0;i<bodies.length;i++) {
      const a=bodies[i];
      for (let j=i+1;j<bodies.length;j++) {
        const b=bodies[j], mass=a.im+b.im;
        if (!mass || !intersects(a,b)) continue;
        let hit=null;
        for (const one of a.parts) for (const two of b.parts) {
          if (!intersects(one,two)) continue;
          const next=contact(one,two);
          if (next && (!hit || next.depth>hit.depth)) hit=next;
        }
        if (!hit) continue;
        const {x,y,nx,ny,depth}=hit;
        collide(a,b,x,y,nx,ny);
        const correction=Math.max(0,depth-.04)*.82/mass;
        translate(a,-nx*correction*a.im,-ny*correction*a.im);
        translate(b,nx*correction*b.im,ny*correction*b.im);
      }
    }
    // A pair correction can push a neighbour through the floor on the last pass.
    for (const a of bodies) if (!a.fixed) boundary(a,v);
  }
}
