(() => {
const modules = {};
const define = (name, deps, factory) => { modules[name] = { deps, factory }; };
const load = (name) => {
    const m = modules[name];
    if(!m) throw new Error("Missing module " + name);
    if(!m.exports){
        m.exports = {};
        const base = name.split("/").slice(0, -1);
        const value = m.factory(...m.deps.map((d) => {
            if(d === "require") return load;
            if(d === "exports") return m.exports;
            if(!d.startsWith(".")) return load(d);
            const path = base.slice();
            for(const part of d.split("/")) part === ".." ? path.pop() : part !== "." && path.push(part);
            return load(path.join("/"));
        }));
        if(value !== undefined) m.exports = value;
    }
    return m.exports;
};
define("gl-matrix", ["exports"], (exports) => { const module = { exports }; const define = undefined;
/*!
@fileoverview gl-matrix - High performance matrix and vector operations
@author Brandon Jones
@author Colin MacKenzie IV
@version 3.4.3

Copyright (c) 2015-2021, Brandon Jones, Colin MacKenzie IV.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

*/
!function(t,n){"object"==typeof exports&&"undefined"!=typeof module?n(exports):"function"==typeof define&&define.amd?define(["exports"],n):n((t=t||self).glMatrix={})}(this,(function(t){"use strict";var n=1e-6,a="undefined"!=typeof Float32Array?Float32Array:Array,r=Math.random;var u=Math.PI/180;Math.hypot||(Math.hypot=function(){for(var t=0,n=arguments.length;n--;)t+=arguments[n]*arguments[n];return Math.sqrt(t)});var e=Object.freeze({__proto__:null,EPSILON:n,get ARRAY_TYPE(){return a},RANDOM:r,setMatrixArrayType:function(t){a=t},toRadian:function(t){return t*u},equals:function(t,a){return Math.abs(t-a)<=n*Math.max(1,Math.abs(t),Math.abs(a))}});function o(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=a[0],h=a[1],c=a[2],s=a[3];return t[0]=r*i+e*h,t[1]=u*i+o*h,t[2]=r*c+e*s,t[3]=u*c+o*s,t}function i(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t[3]=n[3]-a[3],t}var h=o,c=i,s=Object.freeze({__proto__:null,create:function(){var t=new a(4);return a!=Float32Array&&(t[1]=0,t[2]=0),t[0]=1,t[3]=1,t},clone:function(t){var n=new a(4);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n},copy:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t},identity:function(t){return t[0]=1,t[1]=0,t[2]=0,t[3]=1,t},fromValues:function(t,n,r,u){var e=new a(4);return e[0]=t,e[1]=n,e[2]=r,e[3]=u,e},set:function(t,n,a,r,u){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t},transpose:function(t,n){if(t===n){var a=n[1];t[1]=n[2],t[2]=a}else t[0]=n[0],t[1]=n[2],t[2]=n[1],t[3]=n[3];return t},invert:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=a*e-u*r;return o?(o=1/o,t[0]=e*o,t[1]=-r*o,t[2]=-u*o,t[3]=a*o,t):null},adjoint:function(t,n){var a=n[0];return t[0]=n[3],t[1]=-n[1],t[2]=-n[2],t[3]=a,t},determinant:function(t){return t[0]*t[3]-t[2]*t[1]},multiply:o,rotate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=Math.sin(a),h=Math.cos(a);return t[0]=r*h+e*i,t[1]=u*h+o*i,t[2]=r*-i+e*h,t[3]=u*-i+o*h,t},scale:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=a[0],h=a[1];return t[0]=r*i,t[1]=u*i,t[2]=e*h,t[3]=o*h,t},fromRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=r,t[1]=a,t[2]=-a,t[3]=r,t},fromScaling:function(t,n){return t[0]=n[0],t[1]=0,t[2]=0,t[3]=n[1],t},str:function(t){return"mat2("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+")"},frob:function(t){return Math.hypot(t[0],t[1],t[2],t[3])},LDU:function(t,n,a,r){return t[2]=r[2]/r[0],a[0]=r[0],a[1]=r[1],a[3]=r[3]-t[2]*a[1],[t,n,a]},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t},subtract:i,exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=a[0],h=a[1],c=a[2],s=a[3];return Math.abs(r-i)<=n*Math.max(1,Math.abs(r),Math.abs(i))&&Math.abs(u-h)<=n*Math.max(1,Math.abs(u),Math.abs(h))&&Math.abs(e-c)<=n*Math.max(1,Math.abs(e),Math.abs(c))&&Math.abs(o-s)<=n*Math.max(1,Math.abs(o),Math.abs(s))},multiplyScalar:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t},multiplyScalarAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t[3]=n[3]+a[3]*r,t},mul:h,sub:c});function M(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=a[0],s=a[1],M=a[2],f=a[3],l=a[4],v=a[5];return t[0]=r*c+e*s,t[1]=u*c+o*s,t[2]=r*M+e*f,t[3]=u*M+o*f,t[4]=r*l+e*v+i,t[5]=u*l+o*v+h,t}function f(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t[3]=n[3]-a[3],t[4]=n[4]-a[4],t[5]=n[5]-a[5],t}var l=M,v=f,b=Object.freeze({__proto__:null,create:function(){var t=new a(6);return a!=Float32Array&&(t[1]=0,t[2]=0,t[4]=0,t[5]=0),t[0]=1,t[3]=1,t},clone:function(t){var n=new a(6);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n[4]=t[4],n[5]=t[5],n},copy:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t},identity:function(t){return t[0]=1,t[1]=0,t[2]=0,t[3]=1,t[4]=0,t[5]=0,t},fromValues:function(t,n,r,u,e,o){var i=new a(6);return i[0]=t,i[1]=n,i[2]=r,i[3]=u,i[4]=e,i[5]=o,i},set:function(t,n,a,r,u,e,o){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t[4]=e,t[5]=o,t},invert:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=a*e-r*u;return h?(h=1/h,t[0]=e*h,t[1]=-r*h,t[2]=-u*h,t[3]=a*h,t[4]=(u*i-e*o)*h,t[5]=(r*o-a*i)*h,t):null},determinant:function(t){return t[0]*t[3]-t[1]*t[2]},multiply:M,rotate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=Math.sin(a),s=Math.cos(a);return t[0]=r*s+e*c,t[1]=u*s+o*c,t[2]=r*-c+e*s,t[3]=u*-c+o*s,t[4]=i,t[5]=h,t},scale:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=a[0],s=a[1];return t[0]=r*c,t[1]=u*c,t[2]=e*s,t[3]=o*s,t[4]=i,t[5]=h,t},translate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=a[0],s=a[1];return t[0]=r,t[1]=u,t[2]=e,t[3]=o,t[4]=r*c+e*s+i,t[5]=u*c+o*s+h,t},fromRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=r,t[1]=a,t[2]=-a,t[3]=r,t[4]=0,t[5]=0,t},fromScaling:function(t,n){return t[0]=n[0],t[1]=0,t[2]=0,t[3]=n[1],t[4]=0,t[5]=0,t},fromTranslation:function(t,n){return t[0]=1,t[1]=0,t[2]=0,t[3]=1,t[4]=n[0],t[5]=n[1],t},str:function(t){return"mat2d("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+", "+t[4]+", "+t[5]+")"},frob:function(t){return Math.hypot(t[0],t[1],t[2],t[3],t[4],t[5],1)},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t[4]=n[4]+a[4],t[5]=n[5]+a[5],t},subtract:f,multiplyScalar:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t[4]=n[4]*a,t[5]=n[5]*a,t},multiplyScalarAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t[3]=n[3]+a[3]*r,t[4]=n[4]+a[4]*r,t[5]=n[5]+a[5]*r,t},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]&&t[4]===n[4]&&t[5]===n[5]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=t[4],h=t[5],c=a[0],s=a[1],M=a[2],f=a[3],l=a[4],v=a[5];return Math.abs(r-c)<=n*Math.max(1,Math.abs(r),Math.abs(c))&&Math.abs(u-s)<=n*Math.max(1,Math.abs(u),Math.abs(s))&&Math.abs(e-M)<=n*Math.max(1,Math.abs(e),Math.abs(M))&&Math.abs(o-f)<=n*Math.max(1,Math.abs(o),Math.abs(f))&&Math.abs(i-l)<=n*Math.max(1,Math.abs(i),Math.abs(l))&&Math.abs(h-v)<=n*Math.max(1,Math.abs(h),Math.abs(v))},mul:l,sub:v});function m(){var t=new a(9);return a!=Float32Array&&(t[1]=0,t[2]=0,t[3]=0,t[5]=0,t[6]=0,t[7]=0),t[0]=1,t[4]=1,t[8]=1,t}function d(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=n[8],f=a[0],l=a[1],v=a[2],b=a[3],m=a[4],d=a[5],p=a[6],x=a[7],y=a[8];return t[0]=f*r+l*o+v*c,t[1]=f*u+l*i+v*s,t[2]=f*e+l*h+v*M,t[3]=b*r+m*o+d*c,t[4]=b*u+m*i+d*s,t[5]=b*e+m*h+d*M,t[6]=p*r+x*o+y*c,t[7]=p*u+x*i+y*s,t[8]=p*e+x*h+y*M,t}function p(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t[3]=n[3]-a[3],t[4]=n[4]-a[4],t[5]=n[5]-a[5],t[6]=n[6]-a[6],t[7]=n[7]-a[7],t[8]=n[8]-a[8],t}var x=d,y=p,q=Object.freeze({__proto__:null,create:m,fromMat4:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[4],t[4]=n[5],t[5]=n[6],t[6]=n[8],t[7]=n[9],t[8]=n[10],t},clone:function(t){var n=new a(9);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n[4]=t[4],n[5]=t[5],n[6]=t[6],n[7]=t[7],n[8]=t[8],n},copy:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t},fromValues:function(t,n,r,u,e,o,i,h,c){var s=new a(9);return s[0]=t,s[1]=n,s[2]=r,s[3]=u,s[4]=e,s[5]=o,s[6]=i,s[7]=h,s[8]=c,s},set:function(t,n,a,r,u,e,o,i,h,c){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t[4]=e,t[5]=o,t[6]=i,t[7]=h,t[8]=c,t},identity:function(t){return t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=1,t[5]=0,t[6]=0,t[7]=0,t[8]=1,t},transpose:function(t,n){if(t===n){var a=n[1],r=n[2],u=n[5];t[1]=n[3],t[2]=n[6],t[3]=a,t[5]=n[7],t[6]=r,t[7]=u}else t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8];return t},invert:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=n[6],c=n[7],s=n[8],M=s*o-i*c,f=-s*e+i*h,l=c*e-o*h,v=a*M+r*f+u*l;return v?(v=1/v,t[0]=M*v,t[1]=(-s*r+u*c)*v,t[2]=(i*r-u*o)*v,t[3]=f*v,t[4]=(s*a-u*h)*v,t[5]=(-i*a+u*e)*v,t[6]=l*v,t[7]=(-c*a+r*h)*v,t[8]=(o*a-r*e)*v,t):null},adjoint:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=n[6],c=n[7],s=n[8];return t[0]=o*s-i*c,t[1]=u*c-r*s,t[2]=r*i-u*o,t[3]=i*h-e*s,t[4]=a*s-u*h,t[5]=u*e-a*i,t[6]=e*c-o*h,t[7]=r*h-a*c,t[8]=a*o-r*e,t},determinant:function(t){var n=t[0],a=t[1],r=t[2],u=t[3],e=t[4],o=t[5],i=t[6],h=t[7],c=t[8];return n*(c*e-o*h)+a*(-c*u+o*i)+r*(h*u-e*i)},multiply:d,translate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=n[8],f=a[0],l=a[1];return t[0]=r,t[1]=u,t[2]=e,t[3]=o,t[4]=i,t[5]=h,t[6]=f*r+l*o+c,t[7]=f*u+l*i+s,t[8]=f*e+l*h+M,t},rotate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=n[8],f=Math.sin(a),l=Math.cos(a);return t[0]=l*r+f*o,t[1]=l*u+f*i,t[2]=l*e+f*h,t[3]=l*o-f*r,t[4]=l*i-f*u,t[5]=l*h-f*e,t[6]=c,t[7]=s,t[8]=M,t},scale:function(t,n,a){var r=a[0],u=a[1];return t[0]=r*n[0],t[1]=r*n[1],t[2]=r*n[2],t[3]=u*n[3],t[4]=u*n[4],t[5]=u*n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t},fromTranslation:function(t,n){return t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=1,t[5]=0,t[6]=n[0],t[7]=n[1],t[8]=1,t},fromRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=r,t[1]=a,t[2]=0,t[3]=-a,t[4]=r,t[5]=0,t[6]=0,t[7]=0,t[8]=1,t},fromScaling:function(t,n){return t[0]=n[0],t[1]=0,t[2]=0,t[3]=0,t[4]=n[1],t[5]=0,t[6]=0,t[7]=0,t[8]=1,t},fromMat2d:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=0,t[3]=n[2],t[4]=n[3],t[5]=0,t[6]=n[4],t[7]=n[5],t[8]=1,t},fromQuat:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=a+a,i=r+r,h=u+u,c=a*o,s=r*o,M=r*i,f=u*o,l=u*i,v=u*h,b=e*o,m=e*i,d=e*h;return t[0]=1-M-v,t[3]=s-d,t[6]=f+m,t[1]=s+d,t[4]=1-c-v,t[7]=l-b,t[2]=f-m,t[5]=l+b,t[8]=1-c-M,t},normalFromMat4:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=n[6],c=n[7],s=n[8],M=n[9],f=n[10],l=n[11],v=n[12],b=n[13],m=n[14],d=n[15],p=a*i-r*o,x=a*h-u*o,y=a*c-e*o,q=r*h-u*i,g=r*c-e*i,_=u*c-e*h,A=s*b-M*v,w=s*m-f*v,R=s*d-l*v,z=M*m-f*b,O=M*d-l*b,j=f*d-l*m,P=p*j-x*O+y*z+q*R-g*w+_*A;return P?(P=1/P,t[0]=(i*j-h*O+c*z)*P,t[1]=(h*R-o*j-c*w)*P,t[2]=(o*O-i*R+c*A)*P,t[3]=(u*O-r*j-e*z)*P,t[4]=(a*j-u*R+e*w)*P,t[5]=(r*R-a*O-e*A)*P,t[6]=(b*_-m*g+d*q)*P,t[7]=(m*y-v*_-d*x)*P,t[8]=(v*g-b*y+d*p)*P,t):null},projection:function(t,n,a){return t[0]=2/n,t[1]=0,t[2]=0,t[3]=0,t[4]=-2/a,t[5]=0,t[6]=-1,t[7]=1,t[8]=1,t},str:function(t){return"mat3("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+", "+t[4]+", "+t[5]+", "+t[6]+", "+t[7]+", "+t[8]+")"},frob:function(t){return Math.hypot(t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],t[8])},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t[4]=n[4]+a[4],t[5]=n[5]+a[5],t[6]=n[6]+a[6],t[7]=n[7]+a[7],t[8]=n[8]+a[8],t},subtract:p,multiplyScalar:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t[4]=n[4]*a,t[5]=n[5]*a,t[6]=n[6]*a,t[7]=n[7]*a,t[8]=n[8]*a,t},multiplyScalarAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t[3]=n[3]+a[3]*r,t[4]=n[4]+a[4]*r,t[5]=n[5]+a[5]*r,t[6]=n[6]+a[6]*r,t[7]=n[7]+a[7]*r,t[8]=n[8]+a[8]*r,t},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]&&t[4]===n[4]&&t[5]===n[5]&&t[6]===n[6]&&t[7]===n[7]&&t[8]===n[8]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=t[4],h=t[5],c=t[6],s=t[7],M=t[8],f=a[0],l=a[1],v=a[2],b=a[3],m=a[4],d=a[5],p=a[6],x=a[7],y=a[8];return Math.abs(r-f)<=n*Math.max(1,Math.abs(r),Math.abs(f))&&Math.abs(u-l)<=n*Math.max(1,Math.abs(u),Math.abs(l))&&Math.abs(e-v)<=n*Math.max(1,Math.abs(e),Math.abs(v))&&Math.abs(o-b)<=n*Math.max(1,Math.abs(o),Math.abs(b))&&Math.abs(i-m)<=n*Math.max(1,Math.abs(i),Math.abs(m))&&Math.abs(h-d)<=n*Math.max(1,Math.abs(h),Math.abs(d))&&Math.abs(c-p)<=n*Math.max(1,Math.abs(c),Math.abs(p))&&Math.abs(s-x)<=n*Math.max(1,Math.abs(s),Math.abs(x))&&Math.abs(M-y)<=n*Math.max(1,Math.abs(M),Math.abs(y))},mul:x,sub:y});function g(t){return t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=1,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=1,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t}function _(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=n[8],f=n[9],l=n[10],v=n[11],b=n[12],m=n[13],d=n[14],p=n[15],x=a[0],y=a[1],q=a[2],g=a[3];return t[0]=x*r+y*i+q*M+g*b,t[1]=x*u+y*h+q*f+g*m,t[2]=x*e+y*c+q*l+g*d,t[3]=x*o+y*s+q*v+g*p,x=a[4],y=a[5],q=a[6],g=a[7],t[4]=x*r+y*i+q*M+g*b,t[5]=x*u+y*h+q*f+g*m,t[6]=x*e+y*c+q*l+g*d,t[7]=x*o+y*s+q*v+g*p,x=a[8],y=a[9],q=a[10],g=a[11],t[8]=x*r+y*i+q*M+g*b,t[9]=x*u+y*h+q*f+g*m,t[10]=x*e+y*c+q*l+g*d,t[11]=x*o+y*s+q*v+g*p,x=a[12],y=a[13],q=a[14],g=a[15],t[12]=x*r+y*i+q*M+g*b,t[13]=x*u+y*h+q*f+g*m,t[14]=x*e+y*c+q*l+g*d,t[15]=x*o+y*s+q*v+g*p,t}function A(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=r+r,h=u+u,c=e+e,s=r*i,M=r*h,f=r*c,l=u*h,v=u*c,b=e*c,m=o*i,d=o*h,p=o*c;return t[0]=1-(l+b),t[1]=M+p,t[2]=f-d,t[3]=0,t[4]=M-p,t[5]=1-(s+b),t[6]=v+m,t[7]=0,t[8]=f+d,t[9]=v-m,t[10]=1-(s+l),t[11]=0,t[12]=a[0],t[13]=a[1],t[14]=a[2],t[15]=1,t}function w(t,n){return t[0]=n[12],t[1]=n[13],t[2]=n[14],t}function R(t,n){var a=n[0],r=n[1],u=n[2],e=n[4],o=n[5],i=n[6],h=n[8],c=n[9],s=n[10];return t[0]=Math.hypot(a,r,u),t[1]=Math.hypot(e,o,i),t[2]=Math.hypot(h,c,s),t}function z(t,n){var r=new a(3);R(r,n);var u=1/r[0],e=1/r[1],o=1/r[2],i=n[0]*u,h=n[1]*e,c=n[2]*o,s=n[4]*u,M=n[5]*e,f=n[6]*o,l=n[8]*u,v=n[9]*e,b=n[10]*o,m=i+M+b,d=0;return m>0?(d=2*Math.sqrt(m+1),t[3]=.25*d,t[0]=(f-v)/d,t[1]=(l-c)/d,t[2]=(h-s)/d):i>M&&i>b?(d=2*Math.sqrt(1+i-M-b),t[3]=(f-v)/d,t[0]=.25*d,t[1]=(h+s)/d,t[2]=(l+c)/d):M>b?(d=2*Math.sqrt(1+M-i-b),t[3]=(l-c)/d,t[0]=(h+s)/d,t[1]=.25*d,t[2]=(f+v)/d):(d=2*Math.sqrt(1+b-i-M),t[3]=(h-s)/d,t[0]=(l+c)/d,t[1]=(f+v)/d,t[2]=.25*d),t}function O(t,n,a,r,u){var e,o=1/Math.tan(n/2);return t[0]=o/a,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=o,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[11]=-1,t[12]=0,t[13]=0,t[15]=0,null!=u&&u!==1/0?(e=1/(r-u),t[10]=(u+r)*e,t[14]=2*u*r*e):(t[10]=-1,t[14]=-2*r),t}var j=O;function P(t,n,a,r,u,e,o){var i=1/(n-a),h=1/(r-u),c=1/(e-o);return t[0]=-2*i,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=-2*h,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=2*c,t[11]=0,t[12]=(n+a)*i,t[13]=(u+r)*h,t[14]=(o+e)*c,t[15]=1,t}var S=P;function E(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t[3]=n[3]-a[3],t[4]=n[4]-a[4],t[5]=n[5]-a[5],t[6]=n[6]-a[6],t[7]=n[7]-a[7],t[8]=n[8]-a[8],t[9]=n[9]-a[9],t[10]=n[10]-a[10],t[11]=n[11]-a[11],t[12]=n[12]-a[12],t[13]=n[13]-a[13],t[14]=n[14]-a[14],t[15]=n[15]-a[15],t}var T=_,D=E,F=Object.freeze({__proto__:null,create:function(){var t=new a(16);return a!=Float32Array&&(t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0),t[0]=1,t[5]=1,t[10]=1,t[15]=1,t},clone:function(t){var n=new a(16);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n[4]=t[4],n[5]=t[5],n[6]=t[6],n[7]=t[7],n[8]=t[8],n[9]=t[9],n[10]=t[10],n[11]=t[11],n[12]=t[12],n[13]=t[13],n[14]=t[14],n[15]=t[15],n},copy:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],t},fromValues:function(t,n,r,u,e,o,i,h,c,s,M,f,l,v,b,m){var d=new a(16);return d[0]=t,d[1]=n,d[2]=r,d[3]=u,d[4]=e,d[5]=o,d[6]=i,d[7]=h,d[8]=c,d[9]=s,d[10]=M,d[11]=f,d[12]=l,d[13]=v,d[14]=b,d[15]=m,d},set:function(t,n,a,r,u,e,o,i,h,c,s,M,f,l,v,b,m){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t[4]=e,t[5]=o,t[6]=i,t[7]=h,t[8]=c,t[9]=s,t[10]=M,t[11]=f,t[12]=l,t[13]=v,t[14]=b,t[15]=m,t},identity:g,transpose:function(t,n){if(t===n){var a=n[1],r=n[2],u=n[3],e=n[6],o=n[7],i=n[11];t[1]=n[4],t[2]=n[8],t[3]=n[12],t[4]=a,t[6]=n[9],t[7]=n[13],t[8]=r,t[9]=e,t[11]=n[14],t[12]=u,t[13]=o,t[14]=i}else t[0]=n[0],t[1]=n[4],t[2]=n[8],t[3]=n[12],t[4]=n[1],t[5]=n[5],t[6]=n[9],t[7]=n[13],t[8]=n[2],t[9]=n[6],t[10]=n[10],t[11]=n[14],t[12]=n[3],t[13]=n[7],t[14]=n[11],t[15]=n[15];return t},invert:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=n[6],c=n[7],s=n[8],M=n[9],f=n[10],l=n[11],v=n[12],b=n[13],m=n[14],d=n[15],p=a*i-r*o,x=a*h-u*o,y=a*c-e*o,q=r*h-u*i,g=r*c-e*i,_=u*c-e*h,A=s*b-M*v,w=s*m-f*v,R=s*d-l*v,z=M*m-f*b,O=M*d-l*b,j=f*d-l*m,P=p*j-x*O+y*z+q*R-g*w+_*A;return P?(P=1/P,t[0]=(i*j-h*O+c*z)*P,t[1]=(u*O-r*j-e*z)*P,t[2]=(b*_-m*g+d*q)*P,t[3]=(f*g-M*_-l*q)*P,t[4]=(h*R-o*j-c*w)*P,t[5]=(a*j-u*R+e*w)*P,t[6]=(m*y-v*_-d*x)*P,t[7]=(s*_-f*y+l*x)*P,t[8]=(o*O-i*R+c*A)*P,t[9]=(r*R-a*O-e*A)*P,t[10]=(v*g-b*y+d*p)*P,t[11]=(M*y-s*g-l*p)*P,t[12]=(i*w-o*z-h*A)*P,t[13]=(a*z-r*w+u*A)*P,t[14]=(b*x-v*q-m*p)*P,t[15]=(s*q-M*x+f*p)*P,t):null},adjoint:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=n[4],i=n[5],h=n[6],c=n[7],s=n[8],M=n[9],f=n[10],l=n[11],v=n[12],b=n[13],m=n[14],d=n[15];return t[0]=i*(f*d-l*m)-M*(h*d-c*m)+b*(h*l-c*f),t[1]=-(r*(f*d-l*m)-M*(u*d-e*m)+b*(u*l-e*f)),t[2]=r*(h*d-c*m)-i*(u*d-e*m)+b*(u*c-e*h),t[3]=-(r*(h*l-c*f)-i*(u*l-e*f)+M*(u*c-e*h)),t[4]=-(o*(f*d-l*m)-s*(h*d-c*m)+v*(h*l-c*f)),t[5]=a*(f*d-l*m)-s*(u*d-e*m)+v*(u*l-e*f),t[6]=-(a*(h*d-c*m)-o*(u*d-e*m)+v*(u*c-e*h)),t[7]=a*(h*l-c*f)-o*(u*l-e*f)+s*(u*c-e*h),t[8]=o*(M*d-l*b)-s*(i*d-c*b)+v*(i*l-c*M),t[9]=-(a*(M*d-l*b)-s*(r*d-e*b)+v*(r*l-e*M)),t[10]=a*(i*d-c*b)-o*(r*d-e*b)+v*(r*c-e*i),t[11]=-(a*(i*l-c*M)-o*(r*l-e*M)+s*(r*c-e*i)),t[12]=-(o*(M*m-f*b)-s*(i*m-h*b)+v*(i*f-h*M)),t[13]=a*(M*m-f*b)-s*(r*m-u*b)+v*(r*f-u*M),t[14]=-(a*(i*m-h*b)-o*(r*m-u*b)+v*(r*h-u*i)),t[15]=a*(i*f-h*M)-o*(r*f-u*M)+s*(r*h-u*i),t},determinant:function(t){var n=t[0],a=t[1],r=t[2],u=t[3],e=t[4],o=t[5],i=t[6],h=t[7],c=t[8],s=t[9],M=t[10],f=t[11],l=t[12],v=t[13],b=t[14],m=t[15];return(n*o-a*e)*(M*m-f*b)-(n*i-r*e)*(s*m-f*v)+(n*h-u*e)*(s*b-M*v)+(a*i-r*o)*(c*m-f*l)-(a*h-u*o)*(c*b-M*l)+(r*h-u*i)*(c*v-s*l)},multiply:_,translate:function(t,n,a){var r,u,e,o,i,h,c,s,M,f,l,v,b=a[0],m=a[1],d=a[2];return n===t?(t[12]=n[0]*b+n[4]*m+n[8]*d+n[12],t[13]=n[1]*b+n[5]*m+n[9]*d+n[13],t[14]=n[2]*b+n[6]*m+n[10]*d+n[14],t[15]=n[3]*b+n[7]*m+n[11]*d+n[15]):(r=n[0],u=n[1],e=n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=n[8],f=n[9],l=n[10],v=n[11],t[0]=r,t[1]=u,t[2]=e,t[3]=o,t[4]=i,t[5]=h,t[6]=c,t[7]=s,t[8]=M,t[9]=f,t[10]=l,t[11]=v,t[12]=r*b+i*m+M*d+n[12],t[13]=u*b+h*m+f*d+n[13],t[14]=e*b+c*m+l*d+n[14],t[15]=o*b+s*m+v*d+n[15]),t},scale:function(t,n,a){var r=a[0],u=a[1],e=a[2];return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=n[3]*r,t[4]=n[4]*u,t[5]=n[5]*u,t[6]=n[6]*u,t[7]=n[7]*u,t[8]=n[8]*e,t[9]=n[9]*e,t[10]=n[10]*e,t[11]=n[11]*e,t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],t},rotate:function(t,a,r,u){var e,o,i,h,c,s,M,f,l,v,b,m,d,p,x,y,q,g,_,A,w,R,z,O,j=u[0],P=u[1],S=u[2],E=Math.hypot(j,P,S);return E<n?null:(j*=E=1/E,P*=E,S*=E,e=Math.sin(r),i=1-(o=Math.cos(r)),h=a[0],c=a[1],s=a[2],M=a[3],f=a[4],l=a[5],v=a[6],b=a[7],m=a[8],d=a[9],p=a[10],x=a[11],y=j*j*i+o,q=P*j*i+S*e,g=S*j*i-P*e,_=j*P*i-S*e,A=P*P*i+o,w=S*P*i+j*e,R=j*S*i+P*e,z=P*S*i-j*e,O=S*S*i+o,t[0]=h*y+f*q+m*g,t[1]=c*y+l*q+d*g,t[2]=s*y+v*q+p*g,t[3]=M*y+b*q+x*g,t[4]=h*_+f*A+m*w,t[5]=c*_+l*A+d*w,t[6]=s*_+v*A+p*w,t[7]=M*_+b*A+x*w,t[8]=h*R+f*z+m*O,t[9]=c*R+l*z+d*O,t[10]=s*R+v*z+p*O,t[11]=M*R+b*z+x*O,a!==t&&(t[12]=a[12],t[13]=a[13],t[14]=a[14],t[15]=a[15]),t)},rotateX:function(t,n,a){var r=Math.sin(a),u=Math.cos(a),e=n[4],o=n[5],i=n[6],h=n[7],c=n[8],s=n[9],M=n[10],f=n[11];return n!==t&&(t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15]),t[4]=e*u+c*r,t[5]=o*u+s*r,t[6]=i*u+M*r,t[7]=h*u+f*r,t[8]=c*u-e*r,t[9]=s*u-o*r,t[10]=M*u-i*r,t[11]=f*u-h*r,t},rotateY:function(t,n,a){var r=Math.sin(a),u=Math.cos(a),e=n[0],o=n[1],i=n[2],h=n[3],c=n[8],s=n[9],M=n[10],f=n[11];return n!==t&&(t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15]),t[0]=e*u-c*r,t[1]=o*u-s*r,t[2]=i*u-M*r,t[3]=h*u-f*r,t[8]=e*r+c*u,t[9]=o*r+s*u,t[10]=i*r+M*u,t[11]=h*r+f*u,t},rotateZ:function(t,n,a){var r=Math.sin(a),u=Math.cos(a),e=n[0],o=n[1],i=n[2],h=n[3],c=n[4],s=n[5],M=n[6],f=n[7];return n!==t&&(t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15]),t[0]=e*u+c*r,t[1]=o*u+s*r,t[2]=i*u+M*r,t[3]=h*u+f*r,t[4]=c*u-e*r,t[5]=s*u-o*r,t[6]=M*u-i*r,t[7]=f*u-h*r,t},fromTranslation:function(t,n){return t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=1,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=1,t[11]=0,t[12]=n[0],t[13]=n[1],t[14]=n[2],t[15]=1,t},fromScaling:function(t,n){return t[0]=n[0],t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=n[1],t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=n[2],t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t},fromRotation:function(t,a,r){var u,e,o,i=r[0],h=r[1],c=r[2],s=Math.hypot(i,h,c);return s<n?null:(i*=s=1/s,h*=s,c*=s,u=Math.sin(a),o=1-(e=Math.cos(a)),t[0]=i*i*o+e,t[1]=h*i*o+c*u,t[2]=c*i*o-h*u,t[3]=0,t[4]=i*h*o-c*u,t[5]=h*h*o+e,t[6]=c*h*o+i*u,t[7]=0,t[8]=i*c*o+h*u,t[9]=h*c*o-i*u,t[10]=c*c*o+e,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t)},fromXRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=1,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=r,t[6]=a,t[7]=0,t[8]=0,t[9]=-a,t[10]=r,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t},fromYRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=r,t[1]=0,t[2]=-a,t[3]=0,t[4]=0,t[5]=1,t[6]=0,t[7]=0,t[8]=a,t[9]=0,t[10]=r,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t},fromZRotation:function(t,n){var a=Math.sin(n),r=Math.cos(n);return t[0]=r,t[1]=a,t[2]=0,t[3]=0,t[4]=-a,t[5]=r,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=1,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t},fromRotationTranslation:A,fromQuat2:function(t,n){var r=new a(3),u=-n[0],e=-n[1],o=-n[2],i=n[3],h=n[4],c=n[5],s=n[6],M=n[7],f=u*u+e*e+o*o+i*i;return f>0?(r[0]=2*(h*i+M*u+c*o-s*e)/f,r[1]=2*(c*i+M*e+s*u-h*o)/f,r[2]=2*(s*i+M*o+h*e-c*u)/f):(r[0]=2*(h*i+M*u+c*o-s*e),r[1]=2*(c*i+M*e+s*u-h*o),r[2]=2*(s*i+M*o+h*e-c*u)),A(t,n,r),t},getTranslation:w,getScaling:R,getRotation:z,fromRotationTranslationScale:function(t,n,a,r){var u=n[0],e=n[1],o=n[2],i=n[3],h=u+u,c=e+e,s=o+o,M=u*h,f=u*c,l=u*s,v=e*c,b=e*s,m=o*s,d=i*h,p=i*c,x=i*s,y=r[0],q=r[1],g=r[2];return t[0]=(1-(v+m))*y,t[1]=(f+x)*y,t[2]=(l-p)*y,t[3]=0,t[4]=(f-x)*q,t[5]=(1-(M+m))*q,t[6]=(b+d)*q,t[7]=0,t[8]=(l+p)*g,t[9]=(b-d)*g,t[10]=(1-(M+v))*g,t[11]=0,t[12]=a[0],t[13]=a[1],t[14]=a[2],t[15]=1,t},fromRotationTranslationScaleOrigin:function(t,n,a,r,u){var e=n[0],o=n[1],i=n[2],h=n[3],c=e+e,s=o+o,M=i+i,f=e*c,l=e*s,v=e*M,b=o*s,m=o*M,d=i*M,p=h*c,x=h*s,y=h*M,q=r[0],g=r[1],_=r[2],A=u[0],w=u[1],R=u[2],z=(1-(b+d))*q,O=(l+y)*q,j=(v-x)*q,P=(l-y)*g,S=(1-(f+d))*g,E=(m+p)*g,T=(v+x)*_,D=(m-p)*_,F=(1-(f+b))*_;return t[0]=z,t[1]=O,t[2]=j,t[3]=0,t[4]=P,t[5]=S,t[6]=E,t[7]=0,t[8]=T,t[9]=D,t[10]=F,t[11]=0,t[12]=a[0]+A-(z*A+P*w+T*R),t[13]=a[1]+w-(O*A+S*w+D*R),t[14]=a[2]+R-(j*A+E*w+F*R),t[15]=1,t},fromQuat:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=a+a,i=r+r,h=u+u,c=a*o,s=r*o,M=r*i,f=u*o,l=u*i,v=u*h,b=e*o,m=e*i,d=e*h;return t[0]=1-M-v,t[1]=s+d,t[2]=f-m,t[3]=0,t[4]=s-d,t[5]=1-c-v,t[6]=l+b,t[7]=0,t[8]=f+m,t[9]=l-b,t[10]=1-c-M,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,t},frustum:function(t,n,a,r,u,e,o){var i=1/(a-n),h=1/(u-r),c=1/(e-o);return t[0]=2*e*i,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=2*e*h,t[6]=0,t[7]=0,t[8]=(a+n)*i,t[9]=(u+r)*h,t[10]=(o+e)*c,t[11]=-1,t[12]=0,t[13]=0,t[14]=o*e*2*c,t[15]=0,t},perspectiveNO:O,perspective:j,perspectiveZO:function(t,n,a,r,u){var e,o=1/Math.tan(n/2);return t[0]=o/a,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=o,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[11]=-1,t[12]=0,t[13]=0,t[15]=0,null!=u&&u!==1/0?(e=1/(r-u),t[10]=u*e,t[14]=u*r*e):(t[10]=-1,t[14]=-r),t},perspectiveFromFieldOfView:function(t,n,a,r){var u=Math.tan(n.upDegrees*Math.PI/180),e=Math.tan(n.downDegrees*Math.PI/180),o=Math.tan(n.leftDegrees*Math.PI/180),i=Math.tan(n.rightDegrees*Math.PI/180),h=2/(o+i),c=2/(u+e);return t[0]=h,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=c,t[6]=0,t[7]=0,t[8]=-(o-i)*h*.5,t[9]=(u-e)*c*.5,t[10]=r/(a-r),t[11]=-1,t[12]=0,t[13]=0,t[14]=r*a/(a-r),t[15]=0,t},orthoNO:P,ortho:S,orthoZO:function(t,n,a,r,u,e,o){var i=1/(n-a),h=1/(r-u),c=1/(e-o);return t[0]=-2*i,t[1]=0,t[2]=0,t[3]=0,t[4]=0,t[5]=-2*h,t[6]=0,t[7]=0,t[8]=0,t[9]=0,t[10]=c,t[11]=0,t[12]=(n+a)*i,t[13]=(u+r)*h,t[14]=e*c,t[15]=1,t},lookAt:function(t,a,r,u){var e,o,i,h,c,s,M,f,l,v,b=a[0],m=a[1],d=a[2],p=u[0],x=u[1],y=u[2],q=r[0],_=r[1],A=r[2];return Math.abs(b-q)<n&&Math.abs(m-_)<n&&Math.abs(d-A)<n?g(t):(M=b-q,f=m-_,l=d-A,e=x*(l*=v=1/Math.hypot(M,f,l))-y*(f*=v),o=y*(M*=v)-p*l,i=p*f-x*M,(v=Math.hypot(e,o,i))?(e*=v=1/v,o*=v,i*=v):(e=0,o=0,i=0),h=f*i-l*o,c=l*e-M*i,s=M*o-f*e,(v=Math.hypot(h,c,s))?(h*=v=1/v,c*=v,s*=v):(h=0,c=0,s=0),t[0]=e,t[1]=h,t[2]=M,t[3]=0,t[4]=o,t[5]=c,t[6]=f,t[7]=0,t[8]=i,t[9]=s,t[10]=l,t[11]=0,t[12]=-(e*b+o*m+i*d),t[13]=-(h*b+c*m+s*d),t[14]=-(M*b+f*m+l*d),t[15]=1,t)},targetTo:function(t,n,a,r){var u=n[0],e=n[1],o=n[2],i=r[0],h=r[1],c=r[2],s=u-a[0],M=e-a[1],f=o-a[2],l=s*s+M*M+f*f;l>0&&(s*=l=1/Math.sqrt(l),M*=l,f*=l);var v=h*f-c*M,b=c*s-i*f,m=i*M-h*s;return(l=v*v+b*b+m*m)>0&&(v*=l=1/Math.sqrt(l),b*=l,m*=l),t[0]=v,t[1]=b,t[2]=m,t[3]=0,t[4]=M*m-f*b,t[5]=f*v-s*m,t[6]=s*b-M*v,t[7]=0,t[8]=s,t[9]=M,t[10]=f,t[11]=0,t[12]=u,t[13]=e,t[14]=o,t[15]=1,t},str:function(t){return"mat4("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+", "+t[4]+", "+t[5]+", "+t[6]+", "+t[7]+", "+t[8]+", "+t[9]+", "+t[10]+", "+t[11]+", "+t[12]+", "+t[13]+", "+t[14]+", "+t[15]+")"},frob:function(t){return Math.hypot(t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],t[8],t[9],t[10],t[11],t[12],t[13],t[14],t[15])},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t[4]=n[4]+a[4],t[5]=n[5]+a[5],t[6]=n[6]+a[6],t[7]=n[7]+a[7],t[8]=n[8]+a[8],t[9]=n[9]+a[9],t[10]=n[10]+a[10],t[11]=n[11]+a[11],t[12]=n[12]+a[12],t[13]=n[13]+a[13],t[14]=n[14]+a[14],t[15]=n[15]+a[15],t},subtract:E,multiplyScalar:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t[4]=n[4]*a,t[5]=n[5]*a,t[6]=n[6]*a,t[7]=n[7]*a,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=n[11]*a,t[12]=n[12]*a,t[13]=n[13]*a,t[14]=n[14]*a,t[15]=n[15]*a,t},multiplyScalarAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t[3]=n[3]+a[3]*r,t[4]=n[4]+a[4]*r,t[5]=n[5]+a[5]*r,t[6]=n[6]+a[6]*r,t[7]=n[7]+a[7]*r,t[8]=n[8]+a[8]*r,t[9]=n[9]+a[9]*r,t[10]=n[10]+a[10]*r,t[11]=n[11]+a[11]*r,t[12]=n[12]+a[12]*r,t[13]=n[13]+a[13]*r,t[14]=n[14]+a[14]*r,t[15]=n[15]+a[15]*r,t},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]&&t[4]===n[4]&&t[5]===n[5]&&t[6]===n[6]&&t[7]===n[7]&&t[8]===n[8]&&t[9]===n[9]&&t[10]===n[10]&&t[11]===n[11]&&t[12]===n[12]&&t[13]===n[13]&&t[14]===n[14]&&t[15]===n[15]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=t[4],h=t[5],c=t[6],s=t[7],M=t[8],f=t[9],l=t[10],v=t[11],b=t[12],m=t[13],d=t[14],p=t[15],x=a[0],y=a[1],q=a[2],g=a[3],_=a[4],A=a[5],w=a[6],R=a[7],z=a[8],O=a[9],j=a[10],P=a[11],S=a[12],E=a[13],T=a[14],D=a[15];return Math.abs(r-x)<=n*Math.max(1,Math.abs(r),Math.abs(x))&&Math.abs(u-y)<=n*Math.max(1,Math.abs(u),Math.abs(y))&&Math.abs(e-q)<=n*Math.max(1,Math.abs(e),Math.abs(q))&&Math.abs(o-g)<=n*Math.max(1,Math.abs(o),Math.abs(g))&&Math.abs(i-_)<=n*Math.max(1,Math.abs(i),Math.abs(_))&&Math.abs(h-A)<=n*Math.max(1,Math.abs(h),Math.abs(A))&&Math.abs(c-w)<=n*Math.max(1,Math.abs(c),Math.abs(w))&&Math.abs(s-R)<=n*Math.max(1,Math.abs(s),Math.abs(R))&&Math.abs(M-z)<=n*Math.max(1,Math.abs(M),Math.abs(z))&&Math.abs(f-O)<=n*Math.max(1,Math.abs(f),Math.abs(O))&&Math.abs(l-j)<=n*Math.max(1,Math.abs(l),Math.abs(j))&&Math.abs(v-P)<=n*Math.max(1,Math.abs(v),Math.abs(P))&&Math.abs(b-S)<=n*Math.max(1,Math.abs(b),Math.abs(S))&&Math.abs(m-E)<=n*Math.max(1,Math.abs(m),Math.abs(E))&&Math.abs(d-T)<=n*Math.max(1,Math.abs(d),Math.abs(T))&&Math.abs(p-D)<=n*Math.max(1,Math.abs(p),Math.abs(D))},mul:T,sub:D});function I(){var t=new a(3);return a!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function L(t){var n=t[0],a=t[1],r=t[2];return Math.hypot(n,a,r)}function V(t,n,r){var u=new a(3);return u[0]=t,u[1]=n,u[2]=r,u}function Q(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t}function Y(t,n,a){return t[0]=n[0]*a[0],t[1]=n[1]*a[1],t[2]=n[2]*a[2],t}function Z(t,n,a){return t[0]=n[0]/a[0],t[1]=n[1]/a[1],t[2]=n[2]/a[2],t}function X(t,n){var a=n[0]-t[0],r=n[1]-t[1],u=n[2]-t[2];return Math.hypot(a,r,u)}function N(t,n){var a=n[0]-t[0],r=n[1]-t[1],u=n[2]-t[2];return a*a+r*r+u*u}function B(t){var n=t[0],a=t[1],r=t[2];return n*n+a*a+r*r}function k(t,n){var a=n[0],r=n[1],u=n[2],e=a*a+r*r+u*u;return e>0&&(e=1/Math.sqrt(e)),t[0]=n[0]*e,t[1]=n[1]*e,t[2]=n[2]*e,t}function U(t,n){return t[0]*n[0]+t[1]*n[1]+t[2]*n[2]}function W(t,n,a){var r=n[0],u=n[1],e=n[2],o=a[0],i=a[1],h=a[2];return t[0]=u*h-e*i,t[1]=e*o-r*h,t[2]=r*i-u*o,t}var C,G=Q,H=Y,J=Z,K=X,$=N,tt=L,nt=B,at=(C=I(),function(t,n,a,r,u,e){var o,i;for(n||(n=3),a||(a=0),i=r?Math.min(r*n+a,t.length):t.length,o=a;o<i;o+=n)C[0]=t[o],C[1]=t[o+1],C[2]=t[o+2],u(C,C,e),t[o]=C[0],t[o+1]=C[1],t[o+2]=C[2];return t}),rt=Object.freeze({__proto__:null,create:I,clone:function(t){var n=new a(3);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n},length:L,fromValues:V,copy:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t},set:function(t,n,a,r){return t[0]=n,t[1]=a,t[2]=r,t},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t},subtract:Q,multiply:Y,divide:Z,ceil:function(t,n){return t[0]=Math.ceil(n[0]),t[1]=Math.ceil(n[1]),t[2]=Math.ceil(n[2]),t},floor:function(t,n){return t[0]=Math.floor(n[0]),t[1]=Math.floor(n[1]),t[2]=Math.floor(n[2]),t},min:function(t,n,a){return t[0]=Math.min(n[0],a[0]),t[1]=Math.min(n[1],a[1]),t[2]=Math.min(n[2],a[2]),t},max:function(t,n,a){return t[0]=Math.max(n[0],a[0]),t[1]=Math.max(n[1],a[1]),t[2]=Math.max(n[2],a[2]),t},round:function(t,n){return t[0]=Math.round(n[0]),t[1]=Math.round(n[1]),t[2]=Math.round(n[2]),t},scale:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t},scaleAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t},distance:X,squaredDistance:N,squaredLength:B,negate:function(t,n){return t[0]=-n[0],t[1]=-n[1],t[2]=-n[2],t},inverse:function(t,n){return t[0]=1/n[0],t[1]=1/n[1],t[2]=1/n[2],t},normalize:k,dot:U,cross:W,lerp:function(t,n,a,r){var u=n[0],e=n[1],o=n[2];return t[0]=u+r*(a[0]-u),t[1]=e+r*(a[1]-e),t[2]=o+r*(a[2]-o),t},hermite:function(t,n,a,r,u,e){var o=e*e,i=o*(2*e-3)+1,h=o*(e-2)+e,c=o*(e-1),s=o*(3-2*e);return t[0]=n[0]*i+a[0]*h+r[0]*c+u[0]*s,t[1]=n[1]*i+a[1]*h+r[1]*c+u[1]*s,t[2]=n[2]*i+a[2]*h+r[2]*c+u[2]*s,t},bezier:function(t,n,a,r,u,e){var o=1-e,i=o*o,h=e*e,c=i*o,s=3*e*i,M=3*h*o,f=h*e;return t[0]=n[0]*c+a[0]*s+r[0]*M+u[0]*f,t[1]=n[1]*c+a[1]*s+r[1]*M+u[1]*f,t[2]=n[2]*c+a[2]*s+r[2]*M+u[2]*f,t},random:function(t,n){n=n||1;var a=2*r()*Math.PI,u=2*r()-1,e=Math.sqrt(1-u*u)*n;return t[0]=Math.cos(a)*e,t[1]=Math.sin(a)*e,t[2]=u*n,t},transformMat4:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=a[3]*r+a[7]*u+a[11]*e+a[15];return o=o||1,t[0]=(a[0]*r+a[4]*u+a[8]*e+a[12])/o,t[1]=(a[1]*r+a[5]*u+a[9]*e+a[13])/o,t[2]=(a[2]*r+a[6]*u+a[10]*e+a[14])/o,t},transformMat3:function(t,n,a){var r=n[0],u=n[1],e=n[2];return t[0]=r*a[0]+u*a[3]+e*a[6],t[1]=r*a[1]+u*a[4]+e*a[7],t[2]=r*a[2]+u*a[5]+e*a[8],t},transformQuat:function(t,n,a){var r=a[0],u=a[1],e=a[2],o=a[3],i=n[0],h=n[1],c=n[2],s=u*c-e*h,M=e*i-r*c,f=r*h-u*i,l=u*f-e*M,v=e*s-r*f,b=r*M-u*s,m=2*o;return s*=m,M*=m,f*=m,l*=2,v*=2,b*=2,t[0]=i+s+l,t[1]=h+M+v,t[2]=c+f+b,t},rotateX:function(t,n,a,r){var u=[],e=[];return u[0]=n[0]-a[0],u[1]=n[1]-a[1],u[2]=n[2]-a[2],e[0]=u[0],e[1]=u[1]*Math.cos(r)-u[2]*Math.sin(r),e[2]=u[1]*Math.sin(r)+u[2]*Math.cos(r),t[0]=e[0]+a[0],t[1]=e[1]+a[1],t[2]=e[2]+a[2],t},rotateY:function(t,n,a,r){var u=[],e=[];return u[0]=n[0]-a[0],u[1]=n[1]-a[1],u[2]=n[2]-a[2],e[0]=u[2]*Math.sin(r)+u[0]*Math.cos(r),e[1]=u[1],e[2]=u[2]*Math.cos(r)-u[0]*Math.sin(r),t[0]=e[0]+a[0],t[1]=e[1]+a[1],t[2]=e[2]+a[2],t},rotateZ:function(t,n,a,r){var u=[],e=[];return u[0]=n[0]-a[0],u[1]=n[1]-a[1],u[2]=n[2]-a[2],e[0]=u[0]*Math.cos(r)-u[1]*Math.sin(r),e[1]=u[0]*Math.sin(r)+u[1]*Math.cos(r),e[2]=u[2],t[0]=e[0]+a[0],t[1]=e[1]+a[1],t[2]=e[2]+a[2],t},angle:function(t,n){var a=t[0],r=t[1],u=t[2],e=n[0],o=n[1],i=n[2],h=Math.sqrt(a*a+r*r+u*u)*Math.sqrt(e*e+o*o+i*i),c=h&&U(t,n)/h;return Math.acos(Math.min(Math.max(c,-1),1))},zero:function(t){return t[0]=0,t[1]=0,t[2]=0,t},str:function(t){return"vec3("+t[0]+", "+t[1]+", "+t[2]+")"},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=a[0],i=a[1],h=a[2];return Math.abs(r-o)<=n*Math.max(1,Math.abs(r),Math.abs(o))&&Math.abs(u-i)<=n*Math.max(1,Math.abs(u),Math.abs(i))&&Math.abs(e-h)<=n*Math.max(1,Math.abs(e),Math.abs(h))},sub:G,mul:H,div:J,dist:K,sqrDist:$,len:tt,sqrLen:nt,forEach:at});function ut(){var t=new a(4);return a!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0,t[3]=0),t}function et(t){var n=new a(4);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n}function ot(t,n,r,u){var e=new a(4);return e[0]=t,e[1]=n,e[2]=r,e[3]=u,e}function it(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t}function ht(t,n,a,r,u){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t}function ct(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t}function st(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t[2]=n[2]-a[2],t[3]=n[3]-a[3],t}function Mt(t,n,a){return t[0]=n[0]*a[0],t[1]=n[1]*a[1],t[2]=n[2]*a[2],t[3]=n[3]*a[3],t}function ft(t,n,a){return t[0]=n[0]/a[0],t[1]=n[1]/a[1],t[2]=n[2]/a[2],t[3]=n[3]/a[3],t}function lt(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t}function vt(t,n){var a=n[0]-t[0],r=n[1]-t[1],u=n[2]-t[2],e=n[3]-t[3];return Math.hypot(a,r,u,e)}function bt(t,n){var a=n[0]-t[0],r=n[1]-t[1],u=n[2]-t[2],e=n[3]-t[3];return a*a+r*r+u*u+e*e}function mt(t){var n=t[0],a=t[1],r=t[2],u=t[3];return Math.hypot(n,a,r,u)}function dt(t){var n=t[0],a=t[1],r=t[2],u=t[3];return n*n+a*a+r*r+u*u}function pt(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=a*a+r*r+u*u+e*e;return o>0&&(o=1/Math.sqrt(o)),t[0]=a*o,t[1]=r*o,t[2]=u*o,t[3]=e*o,t}function xt(t,n){return t[0]*n[0]+t[1]*n[1]+t[2]*n[2]+t[3]*n[3]}function yt(t,n,a,r){var u=n[0],e=n[1],o=n[2],i=n[3];return t[0]=u+r*(a[0]-u),t[1]=e+r*(a[1]-e),t[2]=o+r*(a[2]-o),t[3]=i+r*(a[3]-i),t}function qt(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]}function gt(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=a[0],h=a[1],c=a[2],s=a[3];return Math.abs(r-i)<=n*Math.max(1,Math.abs(r),Math.abs(i))&&Math.abs(u-h)<=n*Math.max(1,Math.abs(u),Math.abs(h))&&Math.abs(e-c)<=n*Math.max(1,Math.abs(e),Math.abs(c))&&Math.abs(o-s)<=n*Math.max(1,Math.abs(o),Math.abs(s))}var _t=st,At=Mt,wt=ft,Rt=vt,zt=bt,Ot=mt,jt=dt,Pt=function(){var t=ut();return function(n,a,r,u,e,o){var i,h;for(a||(a=4),r||(r=0),h=u?Math.min(u*a+r,n.length):n.length,i=r;i<h;i+=a)t[0]=n[i],t[1]=n[i+1],t[2]=n[i+2],t[3]=n[i+3],e(t,t,o),n[i]=t[0],n[i+1]=t[1],n[i+2]=t[2],n[i+3]=t[3];return n}}(),St=Object.freeze({__proto__:null,create:ut,clone:et,fromValues:ot,copy:it,set:ht,add:ct,subtract:st,multiply:Mt,divide:ft,ceil:function(t,n){return t[0]=Math.ceil(n[0]),t[1]=Math.ceil(n[1]),t[2]=Math.ceil(n[2]),t[3]=Math.ceil(n[3]),t},floor:function(t,n){return t[0]=Math.floor(n[0]),t[1]=Math.floor(n[1]),t[2]=Math.floor(n[2]),t[3]=Math.floor(n[3]),t},min:function(t,n,a){return t[0]=Math.min(n[0],a[0]),t[1]=Math.min(n[1],a[1]),t[2]=Math.min(n[2],a[2]),t[3]=Math.min(n[3],a[3]),t},max:function(t,n,a){return t[0]=Math.max(n[0],a[0]),t[1]=Math.max(n[1],a[1]),t[2]=Math.max(n[2],a[2]),t[3]=Math.max(n[3],a[3]),t},round:function(t,n){return t[0]=Math.round(n[0]),t[1]=Math.round(n[1]),t[2]=Math.round(n[2]),t[3]=Math.round(n[3]),t},scale:lt,scaleAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t[2]=n[2]+a[2]*r,t[3]=n[3]+a[3]*r,t},distance:vt,squaredDistance:bt,length:mt,squaredLength:dt,negate:function(t,n){return t[0]=-n[0],t[1]=-n[1],t[2]=-n[2],t[3]=-n[3],t},inverse:function(t,n){return t[0]=1/n[0],t[1]=1/n[1],t[2]=1/n[2],t[3]=1/n[3],t},normalize:pt,dot:xt,cross:function(t,n,a,r){var u=a[0]*r[1]-a[1]*r[0],e=a[0]*r[2]-a[2]*r[0],o=a[0]*r[3]-a[3]*r[0],i=a[1]*r[2]-a[2]*r[1],h=a[1]*r[3]-a[3]*r[1],c=a[2]*r[3]-a[3]*r[2],s=n[0],M=n[1],f=n[2],l=n[3];return t[0]=M*c-f*h+l*i,t[1]=-s*c+f*o-l*e,t[2]=s*h-M*o+l*u,t[3]=-s*i+M*e-f*u,t},lerp:yt,random:function(t,n){var a,u,e,o,i,h;n=n||1;do{i=(a=2*r()-1)*a+(u=2*r()-1)*u}while(i>=1);do{h=(e=2*r()-1)*e+(o=2*r()-1)*o}while(h>=1);var c=Math.sqrt((1-i)/h);return t[0]=n*a,t[1]=n*u,t[2]=n*e*c,t[3]=n*o*c,t},transformMat4:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3];return t[0]=a[0]*r+a[4]*u+a[8]*e+a[12]*o,t[1]=a[1]*r+a[5]*u+a[9]*e+a[13]*o,t[2]=a[2]*r+a[6]*u+a[10]*e+a[14]*o,t[3]=a[3]*r+a[7]*u+a[11]*e+a[15]*o,t},transformQuat:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=a[0],i=a[1],h=a[2],c=a[3],s=c*r+i*e-h*u,M=c*u+h*r-o*e,f=c*e+o*u-i*r,l=-o*r-i*u-h*e;return t[0]=s*c+l*-o+M*-h-f*-i,t[1]=M*c+l*-i+f*-o-s*-h,t[2]=f*c+l*-h+s*-i-M*-o,t[3]=n[3],t},zero:function(t){return t[0]=0,t[1]=0,t[2]=0,t[3]=0,t},str:function(t){return"vec4("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+")"},exactEquals:qt,equals:gt,sub:_t,mul:At,div:wt,dist:Rt,sqrDist:zt,len:Ot,sqrLen:jt,forEach:Pt});function Et(){var t=new a(4);return a!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t[3]=1,t}function Tt(t,n,a){a*=.5;var r=Math.sin(a);return t[0]=r*n[0],t[1]=r*n[1],t[2]=r*n[2],t[3]=Math.cos(a),t}function Dt(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=a[0],h=a[1],c=a[2],s=a[3];return t[0]=r*s+o*i+u*c-e*h,t[1]=u*s+o*h+e*i-r*c,t[2]=e*s+o*c+r*h-u*i,t[3]=o*s-r*i-u*h-e*c,t}function Ft(t,n,a){a*=.5;var r=n[0],u=n[1],e=n[2],o=n[3],i=Math.sin(a),h=Math.cos(a);return t[0]=r*h+o*i,t[1]=u*h+e*i,t[2]=e*h-u*i,t[3]=o*h-r*i,t}function It(t,n,a){a*=.5;var r=n[0],u=n[1],e=n[2],o=n[3],i=Math.sin(a),h=Math.cos(a);return t[0]=r*h-e*i,t[1]=u*h+o*i,t[2]=e*h+r*i,t[3]=o*h-u*i,t}function Lt(t,n,a){a*=.5;var r=n[0],u=n[1],e=n[2],o=n[3],i=Math.sin(a),h=Math.cos(a);return t[0]=r*h+u*i,t[1]=u*h-r*i,t[2]=e*h+o*i,t[3]=o*h-e*i,t}function Vt(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=Math.sqrt(a*a+r*r+u*u),i=Math.exp(e),h=o>0?i*Math.sin(o)/o:0;return t[0]=a*h,t[1]=r*h,t[2]=u*h,t[3]=i*Math.cos(o),t}function Qt(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=Math.sqrt(a*a+r*r+u*u),i=o>0?Math.atan2(o,e)/o:0;return t[0]=a*i,t[1]=r*i,t[2]=u*i,t[3]=.5*Math.log(a*a+r*r+u*u+e*e),t}function Yt(t,a,r,u){var e,o,i,h,c,s=a[0],M=a[1],f=a[2],l=a[3],v=r[0],b=r[1],m=r[2],d=r[3];return(o=s*v+M*b+f*m+l*d)<0&&(o=-o,v=-v,b=-b,m=-m,d=-d),1-o>n?(e=Math.acos(o),i=Math.sin(e),h=Math.sin((1-u)*e)/i,c=Math.sin(u*e)/i):(h=1-u,c=u),t[0]=h*s+c*v,t[1]=h*M+c*b,t[2]=h*f+c*m,t[3]=h*l+c*d,t}function Zt(t,n){var a,r=n[0]+n[4]+n[8];if(r>0)a=Math.sqrt(r+1),t[3]=.5*a,a=.5/a,t[0]=(n[5]-n[7])*a,t[1]=(n[6]-n[2])*a,t[2]=(n[1]-n[3])*a;else{var u=0;n[4]>n[0]&&(u=1),n[8]>n[3*u+u]&&(u=2);var e=(u+1)%3,o=(u+2)%3;a=Math.sqrt(n[3*u+u]-n[3*e+e]-n[3*o+o]+1),t[u]=.5*a,a=.5/a,t[3]=(n[3*e+o]-n[3*o+e])*a,t[e]=(n[3*e+u]+n[3*u+e])*a,t[o]=(n[3*o+u]+n[3*u+o])*a}return t}var Xt,Nt,Bt,kt,Ut,Wt,Ct=et,Gt=ot,Ht=it,Jt=ht,Kt=ct,$t=Dt,tn=lt,nn=xt,an=yt,rn=mt,un=rn,en=dt,on=en,hn=pt,cn=qt,sn=gt,Mn=(Xt=I(),Nt=V(1,0,0),Bt=V(0,1,0),function(t,n,a){var r=U(n,a);return r<-.999999?(W(Xt,Nt,n),tt(Xt)<1e-6&&W(Xt,Bt,n),k(Xt,Xt),Tt(t,Xt,Math.PI),t):r>.999999?(t[0]=0,t[1]=0,t[2]=0,t[3]=1,t):(W(Xt,n,a),t[0]=Xt[0],t[1]=Xt[1],t[2]=Xt[2],t[3]=1+r,hn(t,t))}),fn=(kt=Et(),Ut=Et(),function(t,n,a,r,u,e){return Yt(kt,n,u,e),Yt(Ut,a,r,e),Yt(t,kt,Ut,2*e*(1-e)),t}),ln=(Wt=m(),function(t,n,a,r){return Wt[0]=a[0],Wt[3]=a[1],Wt[6]=a[2],Wt[1]=r[0],Wt[4]=r[1],Wt[7]=r[2],Wt[2]=-n[0],Wt[5]=-n[1],Wt[8]=-n[2],hn(t,Zt(t,Wt))}),vn=Object.freeze({__proto__:null,create:Et,identity:function(t){return t[0]=0,t[1]=0,t[2]=0,t[3]=1,t},setAxisAngle:Tt,getAxisAngle:function(t,a){var r=2*Math.acos(a[3]),u=Math.sin(r/2);return u>n?(t[0]=a[0]/u,t[1]=a[1]/u,t[2]=a[2]/u):(t[0]=1,t[1]=0,t[2]=0),r},getAngle:function(t,n){var a=nn(t,n);return Math.acos(2*a*a-1)},multiply:Dt,rotateX:Ft,rotateY:It,rotateZ:Lt,calculateW:function(t,n){var a=n[0],r=n[1],u=n[2];return t[0]=a,t[1]=r,t[2]=u,t[3]=Math.sqrt(Math.abs(1-a*a-r*r-u*u)),t},exp:Vt,ln:Qt,pow:function(t,n,a){return Qt(t,n),tn(t,t,a),Vt(t,t),t},slerp:Yt,random:function(t){var n=r(),a=r(),u=r(),e=Math.sqrt(1-n),o=Math.sqrt(n);return t[0]=e*Math.sin(2*Math.PI*a),t[1]=e*Math.cos(2*Math.PI*a),t[2]=o*Math.sin(2*Math.PI*u),t[3]=o*Math.cos(2*Math.PI*u),t},invert:function(t,n){var a=n[0],r=n[1],u=n[2],e=n[3],o=a*a+r*r+u*u+e*e,i=o?1/o:0;return t[0]=-a*i,t[1]=-r*i,t[2]=-u*i,t[3]=e*i,t},conjugate:function(t,n){return t[0]=-n[0],t[1]=-n[1],t[2]=-n[2],t[3]=n[3],t},fromMat3:Zt,fromEuler:function(t,n,a,r){var u=.5*Math.PI/180;n*=u,a*=u,r*=u;var e=Math.sin(n),o=Math.cos(n),i=Math.sin(a),h=Math.cos(a),c=Math.sin(r),s=Math.cos(r);return t[0]=e*h*s-o*i*c,t[1]=o*i*s+e*h*c,t[2]=o*h*c-e*i*s,t[3]=o*h*s+e*i*c,t},str:function(t){return"quat("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+")"},clone:Ct,fromValues:Gt,copy:Ht,set:Jt,add:Kt,mul:$t,scale:tn,dot:nn,lerp:an,length:rn,len:un,squaredLength:en,sqrLen:on,normalize:hn,exactEquals:cn,equals:sn,rotationTo:Mn,sqlerp:fn,setAxes:ln});function bn(t,n,a){var r=.5*a[0],u=.5*a[1],e=.5*a[2],o=n[0],i=n[1],h=n[2],c=n[3];return t[0]=o,t[1]=i,t[2]=h,t[3]=c,t[4]=r*c+u*h-e*i,t[5]=u*c+e*o-r*h,t[6]=e*c+r*i-u*o,t[7]=-r*o-u*i-e*h,t}function mn(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t}var dn=Ht;var pn=Ht;function xn(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=a[4],h=a[5],c=a[6],s=a[7],M=n[4],f=n[5],l=n[6],v=n[7],b=a[0],m=a[1],d=a[2],p=a[3];return t[0]=r*p+o*b+u*d-e*m,t[1]=u*p+o*m+e*b-r*d,t[2]=e*p+o*d+r*m-u*b,t[3]=o*p-r*b-u*m-e*d,t[4]=r*s+o*i+u*c-e*h+M*p+v*b+f*d-l*m,t[5]=u*s+o*h+e*i-r*c+f*p+v*m+l*b-M*d,t[6]=e*s+o*c+r*h-u*i+l*p+v*d+M*m-f*b,t[7]=o*s-r*i-u*h-e*c+v*p-M*b-f*m-l*d,t}var yn=xn;var qn=nn;var gn=rn,_n=gn,An=en,wn=An;var Rn=Object.freeze({__proto__:null,create:function(){var t=new a(8);return a!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0,t[4]=0,t[5]=0,t[6]=0,t[7]=0),t[3]=1,t},clone:function(t){var n=new a(8);return n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3],n[4]=t[4],n[5]=t[5],n[6]=t[6],n[7]=t[7],n},fromValues:function(t,n,r,u,e,o,i,h){var c=new a(8);return c[0]=t,c[1]=n,c[2]=r,c[3]=u,c[4]=e,c[5]=o,c[6]=i,c[7]=h,c},fromRotationTranslationValues:function(t,n,r,u,e,o,i){var h=new a(8);h[0]=t,h[1]=n,h[2]=r,h[3]=u;var c=.5*e,s=.5*o,M=.5*i;return h[4]=c*u+s*r-M*n,h[5]=s*u+M*t-c*r,h[6]=M*u+c*n-s*t,h[7]=-c*t-s*n-M*r,h},fromRotationTranslation:bn,fromTranslation:function(t,n){return t[0]=0,t[1]=0,t[2]=0,t[3]=1,t[4]=.5*n[0],t[5]=.5*n[1],t[6]=.5*n[2],t[7]=0,t},fromRotation:function(t,n){return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=0,t[5]=0,t[6]=0,t[7]=0,t},fromMat4:function(t,n){var r=Et();z(r,n);var u=new a(3);return w(u,n),bn(t,r,u),t},copy:mn,identity:function(t){return t[0]=0,t[1]=0,t[2]=0,t[3]=1,t[4]=0,t[5]=0,t[6]=0,t[7]=0,t},set:function(t,n,a,r,u,e,o,i,h){return t[0]=n,t[1]=a,t[2]=r,t[3]=u,t[4]=e,t[5]=o,t[6]=i,t[7]=h,t},getReal:dn,getDual:function(t,n){return t[0]=n[4],t[1]=n[5],t[2]=n[6],t[3]=n[7],t},setReal:pn,setDual:function(t,n){return t[4]=n[0],t[5]=n[1],t[6]=n[2],t[7]=n[3],t},getTranslation:function(t,n){var a=n[4],r=n[5],u=n[6],e=n[7],o=-n[0],i=-n[1],h=-n[2],c=n[3];return t[0]=2*(a*c+e*o+r*h-u*i),t[1]=2*(r*c+e*i+u*o-a*h),t[2]=2*(u*c+e*h+a*i-r*o),t},translate:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=.5*a[0],h=.5*a[1],c=.5*a[2],s=n[4],M=n[5],f=n[6],l=n[7];return t[0]=r,t[1]=u,t[2]=e,t[3]=o,t[4]=o*i+u*c-e*h+s,t[5]=o*h+e*i-r*c+M,t[6]=o*c+r*h-u*i+f,t[7]=-r*i-u*h-e*c+l,t},rotateX:function(t,n,a){var r=-n[0],u=-n[1],e=-n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=i*o+s*r+h*e-c*u,f=h*o+s*u+c*r-i*e,l=c*o+s*e+i*u-h*r,v=s*o-i*r-h*u-c*e;return Ft(t,n,a),r=t[0],u=t[1],e=t[2],o=t[3],t[4]=M*o+v*r+f*e-l*u,t[5]=f*o+v*u+l*r-M*e,t[6]=l*o+v*e+M*u-f*r,t[7]=v*o-M*r-f*u-l*e,t},rotateY:function(t,n,a){var r=-n[0],u=-n[1],e=-n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=i*o+s*r+h*e-c*u,f=h*o+s*u+c*r-i*e,l=c*o+s*e+i*u-h*r,v=s*o-i*r-h*u-c*e;return It(t,n,a),r=t[0],u=t[1],e=t[2],o=t[3],t[4]=M*o+v*r+f*e-l*u,t[5]=f*o+v*u+l*r-M*e,t[6]=l*o+v*e+M*u-f*r,t[7]=v*o-M*r-f*u-l*e,t},rotateZ:function(t,n,a){var r=-n[0],u=-n[1],e=-n[2],o=n[3],i=n[4],h=n[5],c=n[6],s=n[7],M=i*o+s*r+h*e-c*u,f=h*o+s*u+c*r-i*e,l=c*o+s*e+i*u-h*r,v=s*o-i*r-h*u-c*e;return Lt(t,n,a),r=t[0],u=t[1],e=t[2],o=t[3],t[4]=M*o+v*r+f*e-l*u,t[5]=f*o+v*u+l*r-M*e,t[6]=l*o+v*e+M*u-f*r,t[7]=v*o-M*r-f*u-l*e,t},rotateByQuatAppend:function(t,n,a){var r=a[0],u=a[1],e=a[2],o=a[3],i=n[0],h=n[1],c=n[2],s=n[3];return t[0]=i*o+s*r+h*e-c*u,t[1]=h*o+s*u+c*r-i*e,t[2]=c*o+s*e+i*u-h*r,t[3]=s*o-i*r-h*u-c*e,i=n[4],h=n[5],c=n[6],s=n[7],t[4]=i*o+s*r+h*e-c*u,t[5]=h*o+s*u+c*r-i*e,t[6]=c*o+s*e+i*u-h*r,t[7]=s*o-i*r-h*u-c*e,t},rotateByQuatPrepend:function(t,n,a){var r=n[0],u=n[1],e=n[2],o=n[3],i=a[0],h=a[1],c=a[2],s=a[3];return t[0]=r*s+o*i+u*c-e*h,t[1]=u*s+o*h+e*i-r*c,t[2]=e*s+o*c+r*h-u*i,t[3]=o*s-r*i-u*h-e*c,i=a[4],h=a[5],c=a[6],s=a[7],t[4]=r*s+o*i+u*c-e*h,t[5]=u*s+o*h+e*i-r*c,t[6]=e*s+o*c+r*h-u*i,t[7]=o*s-r*i-u*h-e*c,t},rotateAroundAxis:function(t,a,r,u){if(Math.abs(u)<n)return mn(t,a);var e=Math.hypot(r[0],r[1],r[2]);u*=.5;var o=Math.sin(u),i=o*r[0]/e,h=o*r[1]/e,c=o*r[2]/e,s=Math.cos(u),M=a[0],f=a[1],l=a[2],v=a[3];t[0]=M*s+v*i+f*c-l*h,t[1]=f*s+v*h+l*i-M*c,t[2]=l*s+v*c+M*h-f*i,t[3]=v*s-M*i-f*h-l*c;var b=a[4],m=a[5],d=a[6],p=a[7];return t[4]=b*s+p*i+m*c-d*h,t[5]=m*s+p*h+d*i-b*c,t[6]=d*s+p*c+b*h-m*i,t[7]=p*s-b*i-m*h-d*c,t},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t[2]=n[2]+a[2],t[3]=n[3]+a[3],t[4]=n[4]+a[4],t[5]=n[5]+a[5],t[6]=n[6]+a[6],t[7]=n[7]+a[7],t},multiply:xn,mul:yn,scale:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t[2]=n[2]*a,t[3]=n[3]*a,t[4]=n[4]*a,t[5]=n[5]*a,t[6]=n[6]*a,t[7]=n[7]*a,t},dot:qn,lerp:function(t,n,a,r){var u=1-r;return qn(n,a)<0&&(r=-r),t[0]=n[0]*u+a[0]*r,t[1]=n[1]*u+a[1]*r,t[2]=n[2]*u+a[2]*r,t[3]=n[3]*u+a[3]*r,t[4]=n[4]*u+a[4]*r,t[5]=n[5]*u+a[5]*r,t[6]=n[6]*u+a[6]*r,t[7]=n[7]*u+a[7]*r,t},invert:function(t,n){var a=An(n);return t[0]=-n[0]/a,t[1]=-n[1]/a,t[2]=-n[2]/a,t[3]=n[3]/a,t[4]=-n[4]/a,t[5]=-n[5]/a,t[6]=-n[6]/a,t[7]=n[7]/a,t},conjugate:function(t,n){return t[0]=-n[0],t[1]=-n[1],t[2]=-n[2],t[3]=n[3],t[4]=-n[4],t[5]=-n[5],t[6]=-n[6],t[7]=n[7],t},length:gn,len:_n,squaredLength:An,sqrLen:wn,normalize:function(t,n){var a=An(n);if(a>0){a=Math.sqrt(a);var r=n[0]/a,u=n[1]/a,e=n[2]/a,o=n[3]/a,i=n[4],h=n[5],c=n[6],s=n[7],M=r*i+u*h+e*c+o*s;t[0]=r,t[1]=u,t[2]=e,t[3]=o,t[4]=(i-r*M)/a,t[5]=(h-u*M)/a,t[6]=(c-e*M)/a,t[7]=(s-o*M)/a}return t},str:function(t){return"quat2("+t[0]+", "+t[1]+", "+t[2]+", "+t[3]+", "+t[4]+", "+t[5]+", "+t[6]+", "+t[7]+")"},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]&&t[2]===n[2]&&t[3]===n[3]&&t[4]===n[4]&&t[5]===n[5]&&t[6]===n[6]&&t[7]===n[7]},equals:function(t,a){var r=t[0],u=t[1],e=t[2],o=t[3],i=t[4],h=t[5],c=t[6],s=t[7],M=a[0],f=a[1],l=a[2],v=a[3],b=a[4],m=a[5],d=a[6],p=a[7];return Math.abs(r-M)<=n*Math.max(1,Math.abs(r),Math.abs(M))&&Math.abs(u-f)<=n*Math.max(1,Math.abs(u),Math.abs(f))&&Math.abs(e-l)<=n*Math.max(1,Math.abs(e),Math.abs(l))&&Math.abs(o-v)<=n*Math.max(1,Math.abs(o),Math.abs(v))&&Math.abs(i-b)<=n*Math.max(1,Math.abs(i),Math.abs(b))&&Math.abs(h-m)<=n*Math.max(1,Math.abs(h),Math.abs(m))&&Math.abs(c-d)<=n*Math.max(1,Math.abs(c),Math.abs(d))&&Math.abs(s-p)<=n*Math.max(1,Math.abs(s),Math.abs(p))}});function zn(){var t=new a(2);return a!=Float32Array&&(t[0]=0,t[1]=0),t}function On(t,n,a){return t[0]=n[0]-a[0],t[1]=n[1]-a[1],t}function jn(t,n,a){return t[0]=n[0]*a[0],t[1]=n[1]*a[1],t}function Pn(t,n,a){return t[0]=n[0]/a[0],t[1]=n[1]/a[1],t}function Sn(t,n){var a=n[0]-t[0],r=n[1]-t[1];return Math.hypot(a,r)}function En(t,n){var a=n[0]-t[0],r=n[1]-t[1];return a*a+r*r}function Tn(t){var n=t[0],a=t[1];return Math.hypot(n,a)}function Dn(t){var n=t[0],a=t[1];return n*n+a*a}var Fn=Tn,In=On,Ln=jn,Vn=Pn,Qn=Sn,Yn=En,Zn=Dn,Xn=function(){var t=zn();return function(n,a,r,u,e,o){var i,h;for(a||(a=2),r||(r=0),h=u?Math.min(u*a+r,n.length):n.length,i=r;i<h;i+=a)t[0]=n[i],t[1]=n[i+1],e(t,t,o),n[i]=t[0],n[i+1]=t[1];return n}}(),Nn=Object.freeze({__proto__:null,create:zn,clone:function(t){var n=new a(2);return n[0]=t[0],n[1]=t[1],n},fromValues:function(t,n){var r=new a(2);return r[0]=t,r[1]=n,r},copy:function(t,n){return t[0]=n[0],t[1]=n[1],t},set:function(t,n,a){return t[0]=n,t[1]=a,t},add:function(t,n,a){return t[0]=n[0]+a[0],t[1]=n[1]+a[1],t},subtract:On,multiply:jn,divide:Pn,ceil:function(t,n){return t[0]=Math.ceil(n[0]),t[1]=Math.ceil(n[1]),t},floor:function(t,n){return t[0]=Math.floor(n[0]),t[1]=Math.floor(n[1]),t},min:function(t,n,a){return t[0]=Math.min(n[0],a[0]),t[1]=Math.min(n[1],a[1]),t},max:function(t,n,a){return t[0]=Math.max(n[0],a[0]),t[1]=Math.max(n[1],a[1]),t},round:function(t,n){return t[0]=Math.round(n[0]),t[1]=Math.round(n[1]),t},scale:function(t,n,a){return t[0]=n[0]*a,t[1]=n[1]*a,t},scaleAndAdd:function(t,n,a,r){return t[0]=n[0]+a[0]*r,t[1]=n[1]+a[1]*r,t},distance:Sn,squaredDistance:En,length:Tn,squaredLength:Dn,negate:function(t,n){return t[0]=-n[0],t[1]=-n[1],t},inverse:function(t,n){return t[0]=1/n[0],t[1]=1/n[1],t},normalize:function(t,n){var a=n[0],r=n[1],u=a*a+r*r;return u>0&&(u=1/Math.sqrt(u)),t[0]=n[0]*u,t[1]=n[1]*u,t},dot:function(t,n){return t[0]*n[0]+t[1]*n[1]},cross:function(t,n,a){var r=n[0]*a[1]-n[1]*a[0];return t[0]=t[1]=0,t[2]=r,t},lerp:function(t,n,a,r){var u=n[0],e=n[1];return t[0]=u+r*(a[0]-u),t[1]=e+r*(a[1]-e),t},random:function(t,n){n=n||1;var a=2*r()*Math.PI;return t[0]=Math.cos(a)*n,t[1]=Math.sin(a)*n,t},transformMat2:function(t,n,a){var r=n[0],u=n[1];return t[0]=a[0]*r+a[2]*u,t[1]=a[1]*r+a[3]*u,t},transformMat2d:function(t,n,a){var r=n[0],u=n[1];return t[0]=a[0]*r+a[2]*u+a[4],t[1]=a[1]*r+a[3]*u+a[5],t},transformMat3:function(t,n,a){var r=n[0],u=n[1];return t[0]=a[0]*r+a[3]*u+a[6],t[1]=a[1]*r+a[4]*u+a[7],t},transformMat4:function(t,n,a){var r=n[0],u=n[1];return t[0]=a[0]*r+a[4]*u+a[12],t[1]=a[1]*r+a[5]*u+a[13],t},rotate:function(t,n,a,r){var u=n[0]-a[0],e=n[1]-a[1],o=Math.sin(r),i=Math.cos(r);return t[0]=u*i-e*o+a[0],t[1]=u*o+e*i+a[1],t},angle:function(t,n){var a=t[0],r=t[1],u=n[0],e=n[1],o=Math.sqrt(a*a+r*r)*Math.sqrt(u*u+e*e),i=o&&(a*u+r*e)/o;return Math.acos(Math.min(Math.max(i,-1),1))},zero:function(t){return t[0]=0,t[1]=0,t},str:function(t){return"vec2("+t[0]+", "+t[1]+")"},exactEquals:function(t,n){return t[0]===n[0]&&t[1]===n[1]},equals:function(t,a){var r=t[0],u=t[1],e=a[0],o=a[1];return Math.abs(r-e)<=n*Math.max(1,Math.abs(r),Math.abs(e))&&Math.abs(u-o)<=n*Math.max(1,Math.abs(u),Math.abs(o))},len:Fn,sub:In,mul:Ln,div:Vn,dist:Qn,sqrDist:Yn,sqrLen:Zn,forEach:Xn});t.glMatrix=e,t.mat2=s,t.mat2d=b,t.mat3=q,t.mat4=F,t.quat=vn,t.quat2=Rn,t.vec2=Nn,t.vec3=rt,t.vec4=St,Object.defineProperty(t,"__esModule",{value:!0})}));

});
define("shaders/MainFrag.glsl", [], () => "precision highp float;\n\nuniform vec3 uDiffuseLight;\nuniform vec3 uLightPosition;\nuniform vec3 uAmbientLight;\n\n// The lamp near the viewer, used for the gray knot. Its shadow map holds the distance to the nearest\n// surface, seen from the lamp.\nuniform bool uLamp;\nuniform vec3 uLampDirection;\nuniform vec3 uEye;\nuniform mat4 uShadowView;\nuniform sampler2D uShadowMap;\nuniform float uShadowTexel;\nuniform float uShadowBias;\nuniform float uShadowOffset;\nuniform float uShadowFront;       // the smallest depth that the knot can have\nuniform float uShadowDeep;        // the depth of the map divided by its width\nuniform float uLampSize;          // the radius of the lamp divided by its distance\nuniform vec3 uLampLight;         // ambient, diffuse and specular\n\nvarying vec4 vColor;\nvarying vec3 vNormal;\nvarying vec3 vPosition;\n\nfloat unpackDepth(vec4 c) {\n    return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0));\n}\n\n// Sample i of n, spread evenly over a unit disc.\nvec2 onDisc(float i, float n, float turn) {\n    float angle = 2.39996*i + turn;\n    return sqrt((i + 0.5)/n)*vec2(cos(angle), sin(angle));\n}\n\n// The fraction of the lamp that this point sees. The shadow of an edge is blurred in proportion to the\n// size of the lamp and to the distance from the edge.\nfloat lit(vec3 normal) {\n    vec3 p = (uShadowView * vec4(vPosition + uShadowOffset*normal, 1.0)).xyz*0.5 + 0.5;\n    if(p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) {\n        return 1.0;\n    }\n    // Turning the samples by a different angle in each pixel hides their pattern.\n    float turn = 6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));\n    // The surface itself comes nearer to the lamp on one side, if it is tilted.\n    float c = max(dot(normal, uLampDirection), 0.2);\n    float slope = sqrt(1.0 - c*c)/c/uShadowDeep;\n\n    // First the average depth of what is in the way, then how much of the lamp it hides.\n    float least = 1.5*uShadowTexel;\n    float radius = max(least, uShadowDeep*uLampSize*(p.z - uShadowFront));\n    float sum = 0.0, found = 0.0;\n    for(int i = 0; i < 40; i++) {\n        vec2 q = radius*onDisc(float(i), 40.0, turn);\n        float depth = unpackDepth(texture2D(uShadowMap, p.xy + q));\n        if(depth < p.z - uShadowBias - slope*length(q)) {\n            sum += depth;\n            found += 1.0;\n        }\n    }\n    if(found == 0.0) {\n        return 1.0;\n    }\n    radius = max(least, uShadowDeep*uLampSize*(p.z - sum/found));\n    float hidden = 0.0;\n    for(int i = 0; i < 64; i++) {\n        vec2 q = radius*onDisc(float(i), 64.0, turn);\n        if(unpackDepth(texture2D(uShadowMap, p.xy + q)) < p.z - uShadowBias - slope*length(q)) {\n            hidden += 1.0;\n        }\n    }\n    return 1.0 - hidden/64.0;\n}\n\nvoid main() {\n    // Normalize the normal because it is interpolated and not 1.0 in length any more\n    vec3 normal = normalize(vNormal);\n\n    if(uLamp) {\n        vec3 halfway = normalize(uLampDirection + normalize(uEye - vPosition));\n        float facing = max(dot(uLampDirection, normal), 0.0);\n        float light = facing > 0.0 ? lit(normal) : 0.0;\n        float shine = uLampLight.z*pow(max(dot(halfway, normal), 0.0), 40.0);\n        gl_FragColor = vec4(vColor.rgb*(uLampLight.x + uLampLight.y*facing*light) + shine*light, vColor.a);\n        return;\n    }\n\n    // Calculate the light direction and make its length 1.\n    vec3 lightDirection = uLightPosition;\n\n    // The dot product of the light direction and the orientation of a surface (the normal)\n    float nDotL = max(dot(lightDirection, normal), 0.0);\n\n    // Calculate the final color from diffuse reflection and ambient reflection\n    vec3 diffuse = uDiffuseLight * vColor.rgb * nDotL;\n    vec3 ambient = uAmbientLight * vColor.rgb;\n    gl_FragColor = vec4(diffuse + ambient, vColor.a);\n}\n");
define("shaders/MainVertex.glsl", [], () => "precision highp float;\nattribute vec4 aColor;\nattribute vec4 aNormal;\nattribute vec4 aPosition;\n\nuniform mat4 mWorld;\nuniform mat4 mView;\nuniform mat4 mProj;\n\n\nuniform mat3 uNormalMatrix;\n\nvarying vec4 vColor;\nvarying vec3 vNormal;\nvarying vec3 vPosition;\n\nvoid main() {\n    vec4 position = mWorld * aPosition;\n    gl_Position = mProj * mView * position;\n\n    vColor = aColor;\n    vNormal = uNormalMatrix * vec3(aNormal);\n    vPosition = position.xyz;\n}\n");
define("shaders/ShadowFrag.glsl", [], () => "precision highp float;\n\n// Spreads the depth over the four bytes of a pixel.\nvoid main() {\n    vec4 c = fract(gl_FragCoord.z*vec4(1.0, 255.0, 65025.0, 16581375.0));\n    gl_FragColor = c - c.yzww*vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);\n}\n");
define("shaders/ShadowVertex.glsl", [], () => "precision highp float;\nattribute vec4 aPosition;\n\nuniform mat4 mWorld;\nuniform mat4 uShadowView;\n\nvoid main() {\n    gl_Position = uShadowView * mWorld * aPosition;\n    // Whatever is nearer to the lamp than the map reaches still casts a shadow.\n    gl_Position.z = max(gl_Position.z, -gl_Position.w);\n}\n");
define("shaders/firstCompute.wgsl", [], () => "\n\n\nstruct fourier_series {\n    cos : array<vec3f, 6>,\n    sin : array<vec3f, 6>,\n};\n\n\n@group(0) @binding(0)var<uniform> knot_info: fourier_series;\n@group(0) @binding(1)var<storage, read> tlist: array<f32>;\n@group(0) @binding(2)var<storage, read_write> output: array<f32>;\n\n\nconst PI : f32 = 3.1415926535897932384626433832795;\nconst error_field : f32 = 0.0025;\nconst grad_stop_double : f32 = 0.00001;\nconst ptol_stop_double : f32 = 0.001;\n\nconst MAX_ITER : i32 = 150;\noverride BUFFER_SIZE : u32 = 5985 * 100;\n\nvar<workgroup> t_i : array<array<f32, 5>, 16>;\n\nvar<workgroup> abort : array<bool, 16>;\n\nvar<workgroup> vv : array<array<vec3f, 16>, 16>;\nvar<workgroup> nv : array<array<f32, 16>, 16>;\nvar<workgroup> dv : array<array<vec3f, 4>, 16>;\nvar<workgroup> d2v : array<array<vec3f, 4>, 16>;\n\nvar<workgroup> ptol : array<f32, 16>;\nvar<workgroup> grad : array<array<f32, 4>, 16>;\nvar<workgroup> hess : array<array<f32, 16>, 16>;\n\n\nvar<workgroup> diff : array<array<f32, 4>, 16>;\nvar<workgroup> backtrack : array<array<u32, 16>, 16>;\n\n\nfn set_variables(x_index : u32, z_index : u32){\n\n    for(var i : u32 = 0; i<4; i++){\n        vv[z_index][x_index + 4*i] = (\n            knotc(t_i[z_index][x_index + 1]) \n            - knotc(t_i[z_index][i])\n        );\n    }\n\n    vv[z_index][9] = -vv[z_index][11];\n    vv[z_index][14] = -vv[z_index][15];\n\n    for(var i : u32 = 0; i<4; i++){\n        nv[z_index][x_index + 4*i] = length(vv[z_index][x_index + 4*i]);\n    }\n\n\n    if(\n        (nv[z_index][0] < error_field) ||\n        (nv[z_index][1] < error_field) ||\n        (nv[z_index][2] < error_field) ||\n        (nv[z_index][3] < error_field) ||\n        (nv[z_index][5] < error_field) ||\n        (nv[z_index][6] < error_field) ||\n        (nv[z_index][10] < error_field) ||\n        (nv[z_index][11] < error_field) ||\n        (nv[z_index][15] < error_field)){\n        abort[z_index] = true;\n    }\n\n\n    ptol[z_index] = nv[z_index][2]*nv[z_index][5]+nv[z_index][6]*nv[z_index][1]-nv[z_index][0]*nv[z_index][10] \n                    +nv[z_index][2]*nv[z_index][11]+nv[z_index][1]*nv[z_index][15]-nv[z_index][3]*nv[z_index][10];\n\n\n    dv[z_index][x_index] = knotd(t_i[z_index][x_index + 1]);\n    d2v[z_index][x_index] = knotd2(t_i[z_index][x_index + 1]);\n\n}\n    \nfn grad_compute(x : u32, z_index : u32){\n\n    var sgn : array<f32, 3>;\n\n    var index1 : array<u32, 3>;\n    var index2 : array<u32, 3>;\n\n    let dvv : vec3f = dv[z_index][x];\n\n    index2[0] = 1;\n\n    switch x {\n        case 0: {\n            index1[0] = 10;   index1[1] = 2;   index1[2] = 1;\n            index2[0] = 0;   index2[1] = 8;   index2[2] = 12;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(1);\n\n        }\n        case 1: {\n            index1[0] = 6;   index1[1] = 0;   index1[2] = 2;\n            index2[0] = 1;   index2[1] = 13;   index2[2] = 5;\n            sgn[0] = f32(1);   sgn[1] = f32(-1);   sgn[2] = f32(1);\n\n        }\n        case 2: {\n            index1[0] = 5;   index1[1] = 1;   index1[2] = 0;\n            index2[0] = 2;   index2[1] = 6;   index2[2] = 10;\n            sgn[0] = f32(1);   sgn[1] = f32(1);   sgn[2] = f32(-1);\n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n\n    \n\n    let dptol1423 : f32= (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index2[0]])*dot(vv[z_index][index2[0]],dvv) \n        + sgn[1]*(nv[z_index][index1[1]]/nv[z_index][index2[1]])*dot(vv[z_index][index2[1]],dvv)\n        + sgn[2]*(nv[z_index][index1[2]]/nv[z_index][index2[2]])*dot(vv[z_index][index2[2]],dvv)\n    );\n\n    switch x {\n        case 1: {\n            index1[0] = 3;   index1[1] = 2;   index1[2] = 15;\n            index2[0] = 13;   index2[1] = 9;   index2[2] = 1;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(1);\n\n        }\n        case 2: {\n            index1[0] = 1;   index1[1] = 3;   index1[2] = 11;\n            index2[0] = 14;   index2[1] = 10;   index2[2] = 2;\n            sgn[0] = f32(1);   sgn[1] = f32(-1);   sgn[2] = f32(1);\n\n        }\n        case 3: {\n            index1[0] = 2;   index1[1] = 1;   index1[2] = 10;\n            index2[0] = 11;   index2[1] = 15;   index2[2] = 3;\n            sgn[0] = f32(1);   sgn[1] = f32(1);   sgn[2] = f32(-1);\n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n\n\n    let dptol1453 : f32 = (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index2[0]])*dot(vv[z_index][index2[0]],dvv) \n        + sgn[1]*(nv[z_index][index1[1]]/nv[z_index][index2[1]])*dot(vv[z_index][index2[1]],dvv)\n        + sgn[2]*(nv[z_index][index1[2]]/nv[z_index][index2[2]])*dot(vv[z_index][index2[2]],dvv)\n    );\n\n\n    grad[z_index][x] = dptol1423 + dptol1453;\n\n}\n\nfn hess_compute(x : u32, z_index : u32){\n\n    var sgn : array<f32, 3>;\n    \n    var index1 : array<u32, 2>;\n    var index2 : array<u32, 2>;\n    var index3 : array<u32, 2>;\n\n    let dvv : vec3f = dv[z_index][x];\n    let dvdv : f32 = dot(dvv,dvv);\n    let d2vv : vec3f = d2v[z_index][x];\n    \n    index1[1] = 1;\n\n\n    switch x {\n        case 0: {\n            index1[0] = 10;     index1[1] = 0;\n            index2[0] = 2;      index2[1] = 8;      \n            index3[0] = 1;      index3[1] = 12;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(1);\n\n        }\n        case 1: {\n            index1[0] = 6;     index1[1] = 1;\n            index2[0] = 0;      index2[1] = 13;      \n            index3[0] = 2;      index3[1] = 5;\n            sgn[0] = f32(1);   sgn[1] = f32(-1);   sgn[2] = f32(1);\n\n        }\n        case 2: {\n            index1[0] = 5;     index1[1] = 2;\n            index2[0] = 1;      index2[1] = 6;      \n            index3[0] = 0;      index3[1] = 10;\n            sgn[0] = f32(1);   sgn[1] = f32(1);   sgn[2] = f32(-1);\n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n    \n\n    let d2ptol1423_diag : f32 = (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index1[1]])*(dot(vv[z_index][index1[1]],d2vv) + dvdv - pow(dot(vv[z_index][index1[1]],dvv), f32(2))/(pow(nv[z_index][index1[1]], f32(2))))\n        + sgn[1]*(nv[z_index][index2[0]]/nv[z_index][index2[1]])*(dot(vv[z_index][index2[1]],d2vv) + dvdv - pow(dot(vv[z_index][index2[1]],dvv), f32(2))/(pow(nv[z_index][index2[1]], f32(2))))\n        + sgn[2]*(nv[z_index][index3[0]]/nv[z_index][index3[1]])*(dot(vv[z_index][index3[1]],d2vv) + dvdv - pow(dot(vv[z_index][index3[1]],dvv), f32(2))/(pow(nv[z_index][index3[1]], f32(2))))\n    );\n\n    switch x {\n        case 1: {\n            index1[0] = 3;     index1[1] = 13;\n            index2[0] = 2;      index2[1] = 9;      \n            index3[0] = 15;      index3[1] = 1;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(1);\n\n        }\n        case 2: {\n            index1[0] = 1;     index1[1] = 14;\n            index2[0] = 3;      index2[1] = 10;      \n            index3[0] = 11;      index3[1] = 2;\n            sgn[0] = f32(1);   sgn[1] = f32(-1);   sgn[2] = f32(1);\n\n        }\n        case 3: {\n            index1[0] = 2;     index1[1] = 11;\n            index2[0] = 1;      index2[1] = 15;      \n            index3[0] = 10;      index3[1] = 3;\n            sgn[0] = f32(1);   sgn[1] = f32(1);   sgn[2] = f32(-1);\n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n    \n\n    let d2ptol1453_diag : f32 = (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index1[1]])*(dot(vv[z_index][index1[1]],d2vv) + dvdv - pow(dot(vv[z_index][index1[1]],dvv), f32(2))/(pow(nv[z_index][index1[1]], f32(2))))\n        + sgn[1]*(nv[z_index][index2[0]]/nv[z_index][index2[1]])*(dot(vv[z_index][index2[1]],d2vv) + dvdv - pow(dot(vv[z_index][index2[1]],dvv), f32(2))/(pow(nv[z_index][index2[1]], f32(2))))\n        + sgn[2]*(nv[z_index][index3[0]]/nv[z_index][index3[1]])*(dot(vv[z_index][index3[1]],d2vv) + dvdv - pow(dot(vv[z_index][index3[1]],dvv), f32(2))/(pow(nv[z_index][index3[1]], f32(2))))\n    );\n\n    hess[z_index][x + 4*x] = d2ptol1423_diag + d2ptol1453_diag;\n\n    \n    var xindex : u32 = 1;\n    var yindex : u32 = 1;\n\n\n\n    switch x {\n        case 1: {\n            // block index 1\n            index1[0] = 2;    index1[1] = 5;\n            index2[0] = 10;    index2[1] = 0;    \n            index3[0] = 1;    index3[1] = 6;  \n            xindex = 1;\n            yindex = 0;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(-1);        \n\n        }\n        case 2: {\n            // block index 2\n            index1[0] = 1;    index1[1] = 6;\n            index2[0] = 10;    index2[1] = 0;    \n            index3[0] = 2;    index3[1] = 5;    \n            xindex = 2;\n            yindex = 0;\n            sgn[0] = f32(-1);   sgn[1] = f32(-1);   sgn[2] = f32(-1);        \n\n        }\n        case 3: {\n            // block index 6\n            index1[0] = 0;    index1[1] = 10;\n            index2[0] = 6;    index2[1] = 1;    \n            index3[0] = 2;    index3[1] = 5;    \n            xindex = 2;\n            yindex = 1;\n            sgn[0] = f32(1);   sgn[1] = f32(1);   sgn[2] = f32(1);        \n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n    \n\n    let d2ptol1423_non_diag : f32 = (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index1[1]])*(dot(dv[z_index][xindex],dv[z_index][yindex]) - dot(vv[z_index][index1[1]],dv[z_index][xindex])*dot(vv[z_index][index1[1]],dv[z_index][yindex])/(nv[z_index][index1[1]]*nv[z_index][index1[1]]))\n        + sgn[1]/(nv[z_index][index2[0]]*nv[z_index][index2[1]])*dot(vv[z_index][index2[0]],dv[z_index][xindex])*dot(vv[z_index][index2[1]],dv[z_index][yindex])\n        + sgn[2]/(nv[z_index][index3[0]]*nv[z_index][index3[1]])*dot(vv[z_index][index3[0]],dv[z_index][xindex])*dot(vv[z_index][index3[1]],dv[z_index][yindex])\n    );\n\n\n\n    switch x {\n        case 3: {\n            // block index 6\n            index1[0] = 3;    index1[1] = 10;\n            index2[0] = 2;    index2[1] = 11;    \n            index3[0] = 15;    index3[1] = 1;   \n            xindex = 2;\n            yindex = 1; \n            sgn[0] = f32(1);   sgn[1] = f32(-1);   sgn[2] = f32(-1);        \n\n        }\n        case 2: {\n            // block index 7\n            index1[0] = 2;    index1[1] = 11;\n            index2[0] = 3;    index2[1] = 10;    \n            index3[0] = 15;    index3[1] = 1;    \n            xindex = 3;\n            yindex = 1;\n            sgn[0] = f32(-1);   sgn[1] = f32(1);   sgn[2] = f32(1);        \n\n        }\n        case 1: {\n            // block index 11\n            index1[0] = 1;    index1[1] = 15;\n            index2[0] = 3;    index2[1] = 10;    \n            index3[0] = 11;    index3[1] = 2;   \n            xindex = 3;\n            yindex = 2; \n            sgn[0] = f32(-1);   sgn[1] = f32(-1);   sgn[2] = f32(1);        \n\n        }\n        default {\n            sgn[0] = f32(0);   sgn[1] = f32(0);   sgn[2] = f32(0);\n        }\n    }\n    \n\n    let d2ptol1453_non_diag : f32 = (\n        sgn[0]*(nv[z_index][index1[0]]/nv[z_index][index1[1]])*(dot(dv[z_index][xindex],dv[z_index][yindex]) - dot(vv[z_index][index1[1]],dv[z_index][xindex])*dot(vv[z_index][index1[1]],dv[z_index][yindex])/(nv[z_index][index1[1]]*nv[z_index][index1[1]]))\n        + sgn[1]/(nv[z_index][index2[0]]*nv[z_index][index2[1]])*dot(vv[z_index][index2[0]],dv[z_index][xindex])*dot(vv[z_index][index2[1]],dv[z_index][yindex])\n        + sgn[2]/(nv[z_index][index3[0]]*nv[z_index][index3[1]])*dot(vv[z_index][index3[0]],dv[z_index][xindex])*dot(vv[z_index][index3[1]],dv[z_index][yindex])\n    );\n\n\n    switch x {\n        case 3: {\n            hess[z_index][6] = d2ptol1423_non_diag + d2ptol1453_non_diag;\n            hess[z_index][9] = hess[z_index][6];\n        }\n        case 2: {\n            hess[z_index][2] = d2ptol1423_non_diag;\n            hess[z_index][7] = d2ptol1453_non_diag;\n            hess[z_index][8] = hess[z_index][2];\n            hess[z_index][13] = hess[z_index][7];\n\n        }\n        case 1: {\n            hess[z_index][1] = d2ptol1423_non_diag;\n            hess[z_index][11] = d2ptol1453_non_diag;\n            hess[z_index][4] = hess[z_index][1];\n            hess[z_index][14] = hess[z_index][11];\n\n        }\n        default {\n\n        }\n\n    }\n\n}\n\n\n// Workgroup size is 64 so that it is optimized for both AMD and Nvidia GPU. Each of the 16 entries in the y-axis essentially does the same calculations, and the x-axis is divided into four entries, where each entry does different calculations (e.g. each entry calculates each gradient term). \n// I found (4,16) to be the most optimal.\n\n@compute @workgroup_size(4,16)\nfn main(\n    @builtin(workgroup_id) workgroup_id : vec3<u32>,\n    @builtin(local_invocation_id) local_invocation_id : vec3<u32>,\n    @builtin(global_invocation_id) global_invocation_id : vec3<u32>,\n    @builtin(local_invocation_index) local_invocation_index: u32,\n    @builtin(num_workgroups) num_workgroups: vec3<u32>\n) {\n\n    \n\n    let workgroup_index = (\n        workgroup_id.x +\n        workgroup_id.y * num_workgroups.x +\n        workgroup_id.z * num_workgroups.x * num_workgroups.y\n    );\n    \n    let newton_index = (\n        workgroup_index * 16 +\n        local_invocation_id.y\n    );\n    \n\n\n    let global_invocation_index = (\n        workgroup_index * 64 +\n        local_invocation_index\n    );\n\n\n    let tlist_index = (\n        newton_index*5\n    );\n\n\n\n        // Avoid accessing the buffer out of bounds\n    if (tlist_index >= BUFFER_SIZE) {\n        return;\n    }\n\n    var grad_length: f32;\n\n    var i : u32;\n    var grad_dot_diff: f32;\n    var func: f32;\n    var min_backtrack : u32;\n\n    var x_n : array<f32, 5>;\n\n    let c : f32 = 0.0001;\n    const rho : f32 = 0.65;\n\tvar alpha : f32 = pow(rho, f32(4*local_invocation_id.x));\n\t\n\n    t_i[local_invocation_id.y][0] = tlist[tlist_index];\n    t_i[local_invocation_id.y][1] = tlist[tlist_index + 1];\n    t_i[local_invocation_id.y][2] = tlist[tlist_index + 2];\n    t_i[local_invocation_id.y][3] = tlist[tlist_index + 3];\n    t_i[local_invocation_id.y][4] = tlist[tlist_index + 4];\n\n\n    var iter : i32;\n\n    output[tlist_index] = 1.0;\n\n\n    for(iter = 0; iter< MAX_ITER; iter++){\n\n        set_variables(local_invocation_id.x, local_invocation_id.y);\n\n        if(abort[local_invocation_id.y] == true){\n            return;\n        }\n\n\n\n        grad_compute(local_invocation_id.x, local_invocation_id.y);\n        hess_compute(local_invocation_id.x, local_invocation_id.y);\n\n        \n        grad_length = sqrt(\n            pow(grad[local_invocation_id.y][0], 2.0) \n            + pow(grad[local_invocation_id.y][1], 2.0)\n            + pow(grad[local_invocation_id.y][2], 2.0)\n            + pow(grad[local_invocation_id.y][3], 2.0)\n        );\n\n\n        if((grad_length < grad_stop_double) || (ptol[local_invocation_id.y] <= ptol_stop_double)){\n            if(ptol[local_invocation_id.y] > ptol_stop_double){\n                return;\n            }\n\n\n            if(check_order(t_i[local_invocation_id.y])){\n\n                if(check_pentagon(t_i[local_invocation_id.y])){\n\n                    if(local_invocation_id.x == 0){\n                        output[tlist_index] = t_i[local_invocation_id.y][0];\n                        output[tlist_index + 1] = t_i[local_invocation_id.y][1];\n                        output[tlist_index + 2] = t_i[local_invocation_id.y][2];\n                        output[tlist_index + 3] = t_i[local_invocation_id.y][3];\n                        output[tlist_index + 4] = t_i[local_invocation_id.y][4];\n                    }\n                }\n                return;\n            }\n\n            var tmp : f32 = t_i[local_invocation_id.y][1];\n\n            t_i[local_invocation_id.y][1] = t_i[local_invocation_id.y][4];\n            t_i[local_invocation_id.y][4] = tmp;\n            tmp = t_i[local_invocation_id.y][2];\n            t_i[local_invocation_id.y][2] = t_i[local_invocation_id.y][3];\n            t_i[local_invocation_id.y][3] = tmp;\n\n            if(check_order(t_i[local_invocation_id.y])){\n\n                if(check_pentagon(t_i[local_invocation_id.y])){\n\n                    if(local_invocation_id.x == 0){\n                        output[tlist_index] = t_i[local_invocation_id.y][0];\n                        output[tlist_index + 1] = t_i[local_invocation_id.y][1];\n                        output[tlist_index + 2] = t_i[local_invocation_id.y][2];\n                        output[tlist_index + 3] = t_i[local_invocation_id.y][3];\n                        output[tlist_index + 4] = t_i[local_invocation_id.y][4];\n                    }\n            \n                }\n            }\n\n            return;\n\n        }\n\n\n\n        modified_Cholesky(local_invocation_id.y);\n\n\n        grad_dot_diff = (\n            grad[local_invocation_id.y][0] * diff[local_invocation_id.y][0]\n            + grad[local_invocation_id.y][1] * diff[local_invocation_id.y][1]\n            + grad[local_invocation_id.y][2] * diff[local_invocation_id.y][2]\n            + grad[local_invocation_id.y][3] * diff[local_invocation_id.y][3]\n        );\n\n\n        for (i = 0; i < 4; i++)\n        {\n\n            x_n[0] = t_i[local_invocation_id.y][0];\n            x_n[1] = t_i[local_invocation_id.y][1] - alpha*diff[local_invocation_id.y][0];\n            x_n[2] = t_i[local_invocation_id.y][2] - alpha*diff[local_invocation_id.y][1];\n            x_n[3] = t_i[local_invocation_id.y][3] - alpha*diff[local_invocation_id.y][2];\n            x_n[4] = t_i[local_invocation_id.y][4] - alpha*diff[local_invocation_id.y][3];\n\n            func = (\n                length(knotc(x_n[0]) - knotc(x_n[3])) * length(knotc(x_n[1]) - knotc(x_n[2]))\n                + length(knotc(x_n[1]) - knotc(x_n[3])) * length(knotc(x_n[0]) - knotc(x_n[2]))\n                - length(knotc(x_n[0]) - knotc(x_n[1])) * length(knotc(x_n[2]) - knotc(x_n[3]))\n                \n                + length(knotc(x_n[0]) - knotc(x_n[3])) * length(knotc(x_n[2]) - knotc(x_n[4]))\n                + length(knotc(x_n[0]) - knotc(x_n[2])) * length(knotc(x_n[3]) - knotc(x_n[4]))\n                - length(knotc(x_n[0]) - knotc(x_n[4])) * length(knotc(x_n[2]) - knotc(x_n[3]))\n            );\n\n            if(func <= (ptol[local_invocation_id.y] - c*alpha*grad_dot_diff)){\n                backtrack[local_invocation_id.y][4*local_invocation_id.x + i] = 4*local_invocation_id.x + i;\n            } else {\n                backtrack[local_invocation_id.y][4*local_invocation_id.x + i] = 15;\n            }\n\n            alpha = alpha * rho;\n\n        }\n\n\n\n        min_backtrack = 15;\n\n        if(local_invocation_id.x == 0){\n\n            for (i = 0; i < 16; i++)\n            {\n                if(backtrack[local_invocation_id.y][i] < min_backtrack){\n                    min_backtrack = backtrack[local_invocation_id.y][i];\n                }\n            }\n\n            alpha = pow(rho, f32(min_backtrack));\n\n            t_i[local_invocation_id.y][1] = t_i[local_invocation_id.y][1] - alpha*diff[local_invocation_id.y][0];\n            t_i[local_invocation_id.y][2] = t_i[local_invocation_id.y][2] - alpha*diff[local_invocation_id.y][1];\n            t_i[local_invocation_id.y][3] = t_i[local_invocation_id.y][3] - alpha*diff[local_invocation_id.y][2];\n            t_i[local_invocation_id.y][4] = t_i[local_invocation_id.y][4] - alpha*diff[local_invocation_id.y][3];\n        }\n        \n\n        t_i[local_invocation_id.y][local_invocation_id.x + 1] = fract(t_i[local_invocation_id.y][local_invocation_id.x + 1]);\n\n        proxim(local_invocation_id.x, local_invocation_id.y, error_field);\n\n        if(abort[local_invocation_id.y] == true){\n            return;\n        }\n\n        iter ++;\n\n    }\n\n\n}\n\nfn check_order(t_i : array<f32, 5>) -> bool{\n    if(\n        (t_i[0] < t_i[1])\n        && (t_i[1] < t_i[2])\n        && (t_i[2] < t_i[3])\n        && (t_i[3] < t_i[4])\n    ){\n        return true;\n    }else if(\n        (t_i[4] < t_i[0])\n        && (t_i[0] < t_i[1])\n        && (t_i[1] < t_i[2])\n        && (t_i[2] < t_i[3])\n    ){\n        return true;\n    }else if(\n        (t_i[3] < t_i[4])\n        && (t_i[4] < t_i[0])\n        && (t_i[0] < t_i[1])\n        && (t_i[1] < t_i[2])\n    ){\n        return true;\n    }else if(\n        (t_i[2] < t_i[3])\n        && (t_i[3] < t_i[4])\n        && (t_i[4] < t_i[0])\n        && (t_i[0] < t_i[1])\n    ){\n        return true;\n    }else if(\n        (t_i[1] < t_i[2])\n        && (t_i[2] < t_i[3])\n        && (t_i[3] < t_i[4])\n        && (t_i[4] < t_i[0])\n    ){\n        return true;\n    }\n\n    return false;\n}\n\nfn proxim(x : u32, y : u32, proxim_float : f32){\n    for(var i = i32(x) + 1; i < 5; i++){\n        let t_diff = t_i[y][i] - t_i[y][x];\n\n        if((abs(t_diff) < proxim_float)\n            || (abs(t_diff + 1.0) < proxim_float)\n            || (abs(1.0 - t_diff) < proxim_float))\n        {\n            abort[y] = true;\n            return;\n        }\n    }\n}\n\n\nfn modified_Cholesky(z: u32) {\n\n    var max_diag : f32 = 0.0;\n    var max_nondiag : f32 = 0.0;\n\n\n    for (var i = 0; i < 4; i++)\n    {\n        if(abs(hess[z][i*4+i]) > max_diag){\n            max_diag = abs(hess[z][i*4+i]);\n        }\n        for(var j =i+1; j < 4; j++){\n            if(abs(hess[z][i*4+j]) > max_nondiag){\n                max_nondiag = abs(hess[z][i*4+j]);\n            }\n        }\n    }\n\n    var beta2 : f32 = max(max(max_diag, max_nondiag/(sqrt(f32(15)))), 0.0001);\n\n    var temp : array<f32, 16>;\n    var D : array<f32, 4>;\n    var L : array<f32, 16>;\n\n    var theta : array<f32, 4>;\n\n    for(var j =0; j<4; j++){\n        temp[j*4 + j] = hess[z][j*4 + j];\n        for(var s = 0; s< j; s++){\n            temp[j*4 + j] -= D[s]*L[j*4 + s]*L[j*4 + s];\n        }\n        \n        for(var i=j+1; i<4; i++){\n            temp[i*4 + j] = hess[z][i*4 + j];\n            for(var s = 0; s< j; s++){\n                temp[i*4 + j] -= D[s]*L[i*4 + s]*L[j*4 + s];\n            }\n\n            if(theta[j]< abs(temp[i*4 + j])){\n                theta[j]= abs(temp[i*4 + j]);\n            }\n        }\n\n        D[j] = max(max(abs(temp[j*4 + j]), theta[j]*theta[j]/beta2), 0.001);\n        \n        for(var i=j+1; i<4; i++){\n            L[i*4 + j] = temp[i*4 + j]/D[j];\n        }\n        L[j*4 + j] = 1.0;\n    }\n\n    // forward substitution.\n    var y : array<f32, 4>;\n    var sum : f32;\n\n    for (var i = 0; i < 4; i++)\n    {\n        sum = grad[z][i];\n        for (var j = 0; j < i; j++){\n            sum -= L[i*4+j] * y[j];\n        }\n        y[i] = sum / L[i*4 +i];\n    }\n\n\n    // back substitution.\n    // var retval = new Array(4);\n\n    for (var k = 3; k >= 0; k--)\n    {\n        sum = y[k];\n        for (var j = k + 1; j < 4; j++){\n            sum -= L[j*4+k] * diff[z][j] * D[k];\n        }\n        diff[z][k] = sum/(D[k]);\n    }\n\n}\n\n\nfn check_pentagon(t_i : array<f32, 5>) -> bool {\n\n    let v1 = knotc(t_i[0]);\n    let v2 = knotc(t_i[3]);\n    let v3 = knotc(t_i[1]);\n    let v4 = knotc(t_i[4]);\n    let v5 = knotc(t_i[2]);\n\n    let v12 = (v2-v1);\n    let v23 = (v3-v2);\n    let v34 = (v4-v3);\n    let v45 = (v5-v4);\n    let v51 = (v1-v5);\n\n    var sum_angle : f32 = 0.0;\n\n    sum_angle += acos(-1*dot(v12,v23)/(length(v12)*length(v23)));\n    sum_angle += acos(-1*dot(v23,v34)/(length(v23)*length(v34)));\n    sum_angle += acos(-1*dot(v34,v45)/(length(v34)*length(v45)));\n    sum_angle += acos(-1*dot(v45,v51)/(length(v45)*length(v51)));\n    sum_angle += acos(-1*dot(v51,v12)/(length(v51)*length(v12)));\n\n    if(abs(sum_angle - 3*PI) < 0.02){\n        return true;\n    }\n    return false;\n\n\n}\n\n\n\nfn knotc(param : f32) -> vec3f {\n    let t : f32 = 2 * PI * param;\n    let ret : vec3f = (\n        knot_info.cos[0] * cos(t) + knot_info.cos[1] * cos(2*t) + knot_info.cos[2] * cos(3*t) + knot_info.cos[3] * cos(4*t) + knot_info.cos[4] * cos(5*t) + knot_info.cos[5] * cos(6*t)\n        + knot_info.sin[0] * sin(t) + knot_info.sin[1] * sin(2*t) + knot_info.sin[2] * sin(3*t) + knot_info.sin[3] * sin(4*t) + knot_info.sin[4] * sin(5*t)+ knot_info.sin[5] * sin(6*t)\n    );\n\treturn ret;\n}\nfn knotd(param : f32) -> vec3f {\n    let t : f32 = 2 * PI * param;\n    let ret : vec3f = (\n        knot_info.sin[0] * cos(t) + knot_info.sin[1] *2* cos(2*t) + knot_info.sin[2] *3* cos(3*t) + knot_info.sin[3] *4* cos(4*t) + knot_info.sin[4] *5* cos(5*t)+ knot_info.sin[5] *6* cos(6*t)\n        - knot_info.cos[0] * sin(t) - knot_info.cos[1] *2* sin(2*t) - knot_info.cos[2] *3* sin(3*t) - knot_info.cos[3] *4* sin(4*t) - knot_info.cos[4] *5* sin(5*t)- knot_info.cos[5] *6* sin(6*t)\n    );\n\treturn 2*PI*ret;\n}\nfn knotd2(param : f32) -> vec3f {\n    let t : f32 = 2 * PI * param;\n    let ret : vec3f = (\n        knot_info.cos[0] * cos(t) + knot_info.cos[1] *4* cos(2*t) + knot_info.cos[2] *9* cos(3*t) + knot_info.cos[3] *16* cos(4*t) + knot_info.cos[4] *25* cos(5*t)+ knot_info.cos[5] *36* cos(6*t)\n        + knot_info.sin[0] * sin(t) + knot_info.sin[1] *4* sin(2*t) + knot_info.sin[2] *9* sin(3*t) + knot_info.sin[3] *16* sin(4*t) + knot_info.sin[4] *25* sin(5*t)+ knot_info.sin[5] *36* sin(6*t)\n    );\n\treturn -4*PI*PI*ret;\n}\n\n");
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
define("libs/utils/glUtils", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.glUtils = void 0;
    class glUtils {
        static checkWebGL(canvas) {
            /**
             * Check if WebGL is available.
             **/
            const contexts = ["experimental-webgl", "webkit-3d", "moz-webgl"];
            var gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
            if (!gl) {
                for (var i = 0; i < contexts.length; i++) {
                    try {
                        gl = canvas.getContext(contexts[i], { preserveDrawingBuffer: true });
                    }
                    catch (e) { }
                    if (gl) {
                        break;
                    }
                }
            }
            if (!gl) {
                alert("WebGL not available. Please use a new version of Chrome or Firefox.");
                throw new Error("WebGL not available. Please use a new version of Chrome or Firefox.");
            }
            return gl;
        }
        static createProgram(gl, vertexShaderSource, fragmentShaderSource) {
            /**
             * Create and return a shader program
             **/
            var program = gl.createProgram();
            var vertexShader = glUtils.getShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
            var fragmentShader = glUtils.getShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
            gl.attachShader(program, vertexShader);
            gl.attachShader(program, fragmentShader);
            gl.linkProgram(program);
            // Check that shader program was able to link to WebGL
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                var error = gl.getProgramInfoLog(program);
                console.log('Failed to link program: ' + error);
                gl.deleteProgram(program);
                gl.deleteShader(fragmentShader);
                gl.deleteShader(vertexShader);
                return null;
            }
            return program;
        }
        // Render buffers for all the attributes
        static renderBuffers(gl, program, attributes, indices = null) {
            let attributeCount = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
            for (let i = 0; i < attributeCount; ++i) {
                let info = gl.getActiveAttrib(program, i);
                if (!info) {
                    break;
                }
                var objAttribute = attributes[info.name];
                var buffer = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                gl.bufferData(gl.ARRAY_BUFFER, objAttribute.bufferData, gl.STATIC_DRAW);
                var attr = gl.getAttribLocation(program, info.name);
                gl.enableVertexAttribArray(attr);
                gl.vertexAttribPointer(attr, objAttribute.size, gl.FLOAT, false, 0, objAttribute.bufferData.BYTES_PER_ELEMENT * objAttribute.offset);
            }
            if (indices) {
                var indexBuffer = gl.createBuffer();
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
            }
        }
        static bindBuffers(gl, program, attributes, buffers, indexBuffer = null) {
            let attributeCount = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
            for (let i = 0; i < attributeCount; ++i) {
                let info = gl.getActiveAttrib(program, i);
                if (!info) {
                    break;
                }
                var objAttribute = attributes[info.name];
                gl.bindBuffer(gl.ARRAY_BUFFER, buffers[info.name]);
                var attr = gl.getAttribLocation(program, info.name);
                gl.enableVertexAttribArray(attr);
                gl.vertexAttribPointer(attr, objAttribute.size, gl.FLOAT, false, 0, objAttribute.bufferData.BYTES_PER_ELEMENT * objAttribute.offset);
            }
            if (indexBuffer) {
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
            }
        }
        static initBuffers(gl, program, attributes, indices = null) {
            var buffers = {};
            for (const name of Object.keys(attributes)) {
                buffers[name] = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
                gl.bufferData(gl.ARRAY_BUFFER, attributes[name].bufferData, gl.STATIC_DRAW);
            }
            var indexBuffer = null;
            if (indices) {
                indexBuffer = gl.createBuffer();
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
            }
            return [buffers, indexBuffer];
        }
        static getShader(gl, type, source) {
            /**
             * Get, compile, and return an embedded shader object
             **/
            var shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            // Check if compiled successfully
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                console.log("An error occurred compiling the shaders:" + gl.getShaderInfoLog(shader));
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        }
    }
    exports.glUtils = glUtils;
    ;
});
define("libs/models/Camera", ["require", "exports", "gl-matrix"], function (require, exports, gl_matrix_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Camera = exports.FieldOfView = void 0;
    const pi = Math.PI;
    function cos(t) {
        return Math.cos(t);
    }
    function sin(t) {
        return Math.sin(t);
    }
    exports.FieldOfView = pi / 4; // from the bottom to the top of the window
    class Camera {
        constructor() {
            this._basePos = {
                theta: pi / 4,
                phi: pi / 4,
                radius: 12,
                trans: [0, 0, 1.5],
            };
            this._spherical = {
                theta: this._basePos.theta,
                phi: this._basePos.phi,
                radius: this._basePos.radius,
            };
            this._position = [0, 0, 0];
            this._ray = {
                absPos: [0, 0, 0],
                normal: [0, 0],
                toWorld: gl_matrix_1.mat4.create(),
            };
            this._transformation = gl_matrix_1.vec3.copy(gl_matrix_1.vec3.create(), this._basePos.trans);
            this._mView = gl_matrix_1.mat4.create();
            this._mProj = gl_matrix_1.mat4.create();
            this._reset = false;
            this.updateCameraPos();
            this.setRay();
        }
        changeBase(base) {
            this._basePos = base;
            this._spherical = {
                theta: this._basePos.theta,
                phi: this._basePos.phi,
                radius: this._basePos.radius,
            };
            this._transformation = this._basePos.trans;
            this.updateCameraPos();
        }
        // Looks straight down at the xy-plane, with x to the right and y up. Resetting the camera then
        // tilts it.
        lookDown() {
            this.changeBase({ theta: 3 * pi / 2, phi: 0.7, radius: 16, trans: [0, 0, 0] });
            this._transformation = [0, 0, 0];
            this._spherical.phi = 0.0001;
            this._reset = false;
            this.updateCameraPos();
        }
        update(gl, program, width, height) {
            var matViewUniformLocation = gl.getUniformLocation(program, 'mView');
            var matProjUniformLocation = gl.getUniformLocation(program, 'mProj');
            gl.viewport(0, 0, width, height);
            gl_matrix_1.mat4.perspective(this._mProj, exports.FieldOfView, width / height, 1, 5 * this._spherical.radius + 40);
            gl_matrix_1.mat4.lookAt(this._mView, this._position, [0, 0, 0], [0, 0, 1]);
            gl_matrix_1.mat4.translate(this._mView, this._mView, this._transformation);
            gl.uniformMatrix4fv(matViewUniformLocation, false, this._mView);
            gl.uniformMatrix4fv(matProjUniformLocation, false, this._mProj);
        }
        resetCam(gl, program, width, height) {
            const factor = 30;
            const dtheta = (this._basePos.theta - this._spherical.theta);
            const dphi = (this._basePos.phi - this._spherical.phi);
            const drad = (this._basePos.radius - this._spherical.radius);
            if ((dtheta < -pi) || (dtheta >= 0)) {
                this._spherical.theta += Math.sqrt(Math.abs(dtheta)) / factor;
            }
            else {
                this._spherical.theta -= Math.sqrt(Math.abs(dtheta)) / factor;
            }
            this._spherical.phi += Math.sign(dphi) * Math.sqrt(Math.abs(dphi)) / factor;
            this._spherical.phi = Math.min(Math.max(0.0001, this._spherical.phi), pi - 0.0001);
            this._spherical.radius += drad / factor;
            var dtrans = gl_matrix_1.vec3.subtract(gl_matrix_1.vec3.create(), this._basePos.trans, this._transformation);
            gl_matrix_1.vec3.scaleAndAdd(this._transformation, this._transformation, dtrans, 1 / factor / 1.6);
            if ((Math.abs(dtheta) < 0.001)
                && (Math.abs(dphi) < 0.001)
                && (Math.abs(drad) < 0.01)
                && (gl_matrix_1.vec3.len(dtrans) < 0.01)) {
                this.reset = false;
            }
            this.updateCameraPos();
            this.update(gl, program, width, height);
        }
        updateCameraPos() {
            if (this._spherical.theta > 2 * pi) {
                this._spherical.theta = this._spherical.theta - 2 * pi;
            }
            if (this._spherical.theta < 0) {
                this._spherical.theta = 2 * pi - this._spherical.theta;
            }
            this._position[0] = this._spherical.radius * sin(this._spherical.phi) * cos(this._spherical.theta);
            this._position[1] = this._spherical.radius * sin(this._spherical.phi) * sin(this._spherical.theta);
            this._position[2] = this._spherical.radius * cos(this._spherical.phi);
        }
        addAngle(dtheta, dphi) {
            // update the latest angle
            this._spherical.phi = this._spherical.phi - dphi * Math.sqrt(this._spherical.radius);
            this._spherical.theta = this._spherical.theta - dtheta * Math.sqrt(this._spherical.radius);
            this._spherical.phi = Math.min(Math.max(0.0001, this._spherical.phi), pi - 0.0001);
            this.updateCameraPos();
        }
        addRadius(dradius) {
            this._spherical.radius += dradius * 0.0005 * this._spherical.radius;
            this._spherical.radius = Math.min(Math.max(2, this._spherical.radius), 35);
            this.updateCameraPos();
        }
        transform(dx, dy, transform_z) {
            if (transform_z) {
                this._transformation[2] = this._transformation[2] - sin(this._spherical.phi) * dy * this._spherical.radius;
            }
            else {
                this._transformation[0] = this._transformation[0] - sin(this._spherical.theta) * dx * this._spherical.radius;
                this._transformation[0] = this._transformation[0] + cos(this._spherical.theta) * dy * this._spherical.radius;
                this._transformation[1] = this._transformation[1] + cos(this._spherical.theta) * dx * this._spherical.radius;
                this._transformation[1] = this._transformation[1] + sin(this._spherical.theta) * dy * this._spherical.radius;
            }
            this._transformation[0] = Math.min(Math.max(-15, this._transformation[0]), 15);
            this._transformation[1] = Math.min(Math.max(-15, this._transformation[1]), 15);
            this._transformation[2] = Math.min(Math.max(-15, this._transformation[2]), 15);
        }
        setRay() {
            gl_matrix_1.mat4.invert(this._ray.toWorld, gl_matrix_1.mat4.multiply(gl_matrix_1.mat4.create(), this._mProj, this._mView));
            gl_matrix_1.vec3.subtract(this._ray.absPos, this._position, this._transformation);
            gl_matrix_1.vec2.normalize(this._ray.normal, [this._position[0], this._position[1]]);
        }
        get view() {
            return this._mView;
        }
        get toWorld() {
            return this._ray.toWorld;
        }
        get absPos() {
            return this._ray.absPos;
        }
        get normal() {
            return this._ray.normal;
        }
        get reset() {
            return this._reset;
        }
        set reset(bool) {
            this._reset = bool;
        }
    }
    exports.Camera = Camera;
});
define("libs/models/Light", ["require", "exports", "gl-matrix"], function (require, exports, gl_matrix_2) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Light = void 0;
    class Light {
        static setLight(gl, program, pos = [50, 50, 50]) {
            var light_pos = gl_matrix_2.vec3.normalize(gl_matrix_2.vec3.create(), pos);
            var uAmbientLight = gl.getUniformLocation(program, 'uAmbientLight');
            var uDiffuseLight = gl.getUniformLocation(program, 'uDiffuseLight');
            var uLightPosition = gl.getUniformLocation(program, 'uLightPosition');
            gl.uniform3f(uAmbientLight, 0.75, 0.75, 0.75);
            gl.uniform3f(uDiffuseLight, 0.35, 0.35, 0.35);
            gl.uniform3f(uLightPosition, light_pos[0], light_pos[1], light_pos[2]);
        }
    }
    exports.Light = Light;
});
// A knot diagram in the plane: one polygonal component, open or closed, with over/under data at
// each crossing. Pure data and geometry; DiagramEditor.ts does the drawing and the mouse handling.
define("libs/diagram/Diagram", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Diagram = exports.intersect = exports.Clearance = void 0;
    // Vertices, edges and crossings must stay at least this far apart (diagram units).
    exports.Clearance = 8;
    function dist(p, q) {
        return Math.hypot(p.x - q.x, p.y - q.y);
    }
    function distToSegment(p, a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
        return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
    }
    // Positions along ab and cd where the two segments meet, or null.
    function intersect(a, b, c, d) {
        const rx = b.x - a.x, ry = b.y - a.y;
        const sx = d.x - c.x, sy = d.y - c.y;
        const det = rx * sy - ry * sx;
        if (Math.abs(det) < 1e-12) {
            return null;
        }
        const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / det;
        const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / det;
        return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? [t, u] : null;
    }
    exports.intersect = intersect;
    class Diagram {
        constructor() {
            // edges[i] joins vertices[i] to the next vertex. A closed diagram has as many edges as vertices.
            this.vertices = [];
            this.edges = [];
            this.closed = false;
            this._nextId = 1;
            // For each pair of crossing edges, the id of the edge on top.
            this._over = new Map();
            this._crossings = [];
        }
        get crossings() {
            return this._crossings;
        }
        get isEmpty() {
            return this.vertices.length === 0;
        }
        get isKnot() {
            return this.closed;
        }
        save() {
            return JSON.stringify({
                vertices: this.vertices, edges: this.edges, closed: this.closed,
                nextId: this._nextId, over: Array.from(this._over),
            });
        }
        restore(saved) {
            const s = JSON.parse(saved);
            this.vertices = s.vertices;
            this.edges = s.edges;
            this.closed = s.closed;
            this._nextId = s.nextId;
            this._over = new Map(s.over);
            this.update();
        }
        ends(i) {
            return [this.vertices[i], this.vertices[(i + 1) % this.vertices.length]];
        }
        // Adds a vertex at the end of an open diagram. The new edge passes over whatever it crosses.
        append(p) {
            if (this.vertices.length > 0) {
                this.edges.push({ id: this._nextId++ });
            }
            this.vertices.push({ x: p.x, y: p.y });
            this.update();
        }
        close() {
            this.edges.push({ id: this._nextId++ });
            this.closed = true;
            this.update();
        }
        removeLast() {
            this.vertices.pop();
            this.edges.pop();
            this.update();
        }
        reverse() {
            this.vertices.reverse();
            this.edges.reverse();
            this.update();
        }
        // Opens a closed diagram by removing the edge that leaves vertex i, which becomes the last vertex.
        cut(i) {
            this.vertices = this.vertices.slice(i + 1).concat(this.vertices.slice(0, i + 1));
            this.edges = this.edges.slice(i + 1).concat(this.edges.slice(0, i));
            this.closed = false;
            this.update();
        }
        move(i, p) {
            this.vertices[i] = { x: p.x, y: p.y };
            this.update(this.edgesAt(i));
        }
        // Splits edge i at p. Crossings on the old edge keep their over/under data.
        subdivide(i, p) {
            const old = this.edges[i].id;
            const added = this._nextId++;
            for (const c of this._crossings) {
                if (c.over === i || c.under === i) {
                    const other = this.edges[c.over === i ? c.under : c.over].id;
                    this._over.set(Diagram.key(added, other), c.over === i ? added : other);
                }
            }
            this.vertices.splice(i + 1, 0, { x: p.x, y: p.y });
            this.edges.splice(i + 1, 0, { id: added });
            this._over.delete(Diagram.key(old, added));
            this.update();
        }
        // Removes vertex i and joins its neighbours with a straight edge.
        removeVertex(i) {
            const n = this.vertices.length;
            if (!this.closed && i === n - 1) {
                this.removeLast();
                return;
            }
            this.vertices.splice(i, 1);
            this.edges.splice(i, 1);
            if (this.closed && this.vertices.length < 3) {
                this.closed = false;
                this.edges.splice(this.vertices.length - 1);
            }
            this.update();
        }
        flip(c) {
            const under = this.edges[c.under].id;
            this._over.set(Diagram.key(this.edges[c.over].id, under), under);
            this.update();
        }
        flipAll() {
            for (const c of this._crossings.slice()) {
                this.flip(c);
            }
        }
        // Makes over and under alternate along the curve. For one closed component this always works,
        // because the two visits to a crossing are an odd number of steps apart.
        makeAlternating() {
            const visits = this.visits();
            const seen = new Set();
            visits.forEach((v, k) => {
                if (!seen.has(v.crossing)) {
                    seen.add(v.crossing);
                    const wantOver = k % 2 === 0;
                    if (wantOver !== v.over) {
                        this.flip(v.crossing);
                    }
                }
            });
        }
        // Every passage through a crossing, in order along the curve. `at` is edge index + position.
        visits() {
            const list = [];
            for (const c of this._crossings) {
                list.push({ at: c.over + c.tOver, over: true, crossing: c });
                list.push({ at: c.under + c.tUnder, over: false, crossing: c });
            }
            return list.sort((a, b) => a.at - b.at);
        }
        // A diagram is valid when no vertex, edge or crossing is too close to another to read clearly.
        get isValid() {
            const n = this.vertices.length;
            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    if (dist(this.vertices[i], this.vertices[j]) < exports.Clearance) {
                        return false;
                    }
                }
                for (let e = 0; e < this.edges.length; e++) {
                    if (e === i || (e + 1) % n === i) {
                        continue;
                    }
                    const [a, b] = this.ends(e);
                    if (distToSegment(this.vertices[i], a, b) < exports.Clearance) {
                        return false;
                    }
                }
            }
            for (let i = 0; i < this._crossings.length; i++) {
                for (let j = i + 1; j < this._crossings.length; j++) {
                    if (dist(this._crossings[i].point, this._crossings[j].point) < exports.Clearance) {
                        return false;
                    }
                }
            }
            return true;
        }
        static key(a, b) {
            return a < b ? a + "," + b : b + "," + a;
        }
        edgesAt(i) {
            const n = this.vertices.length;
            return [i, (i + n - 1) % n].filter((e) => e < this.edges.length);
        }
        // Recomputes the crossings. A crossing that has just appeared takes its over/under data from a
        // crossing that slid off a neighbouring edge, if there is one. Otherwise `moved` edges, or else
        // the newer edge, go on top.
        update(moved = []) {
            const m = this.edges.length;
            const next = new Map();
            this._crossings = [];
            const fresh = [];
            const record = (i, j, t, iOver) => {
                const [a, b] = this.ends(i);
                next.set(Diagram.key(this.edges[i].id, this.edges[j].id), this.edges[iOver ? i : j].id);
                this._crossings.push({
                    over: iOver ? i : j,
                    under: iOver ? j : i,
                    point: { x: a.x + t[0] * (b.x - a.x), y: a.y + t[0] * (b.y - a.y) },
                    tOver: iOver ? t[0] : t[1],
                    tUnder: iOver ? t[1] : t[0],
                });
            };
            for (let i = 0; i < m; i++) {
                for (let j = i + 2; j < m; j++) {
                    if (this.closed && i === 0 && j === m - 1) {
                        continue;
                    }
                    const [a, b] = this.ends(i);
                    const [c, d] = this.ends(j);
                    const t = intersect(a, b, c, d);
                    if (!t) {
                        continue;
                    }
                    const over = this._over.get(Diagram.key(this.edges[i].id, this.edges[j].id));
                    if (over === undefined) {
                        fresh.push([i, j, t]);
                    }
                    else {
                        record(i, j, t, over === this.edges[i].id);
                    }
                }
            }
            const neighbours = (e) => [e - 1, e + 1]
                .map((k) => this.closed ? (k + m) % m : k)
                .filter((k) => k >= 0 && k < m);
            for (const [i, j, t] of fresh) {
                const idI = this.edges[i].id, idJ = this.edges[j].id;
                let iOver = null;
                for (const k of neighbours(i)) {
                    const key = Diagram.key(this.edges[k].id, idJ);
                    if (this._over.has(key) && !next.has(key)) {
                        iOver = this._over.get(key) !== idJ;
                    }
                }
                for (const k of neighbours(j)) {
                    const key = Diagram.key(this.edges[k].id, idI);
                    if (this._over.has(key) && !next.has(key)) {
                        iOver = this._over.get(key) === idI;
                    }
                }
                if (iOver === null) {
                    const movedI = moved.includes(i), movedJ = moved.includes(j);
                    iOver = movedI !== movedJ ? movedI : idI > idJ;
                }
                record(i, j, t, iOver);
            }
            this._over = next;
        }
    }
    exports.Diagram = Diagram;
});
// The 2D knot editor. It follows the way SnapPy's link editor works: click to place vertices, click
// the first vertex to close up, click a crossing to change it, drag a vertex to move it.
define("libs/diagram/DiagramEditor", ["require", "exports", "libs/diagram/Diagram"], function (require, exports, Diagram_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiagramEditor = void 0;
    const HitRadius = 9; // pixels
    const ClickDistance = 4; // a press that moves less than this is a click
    const DoubleClickTime = 350; // milliseconds
    const StrandWidth = 4;
    const StrandColor = "#2a6ad1";
    const InvalidColor = "#d13a2a";
    class DiagramEditor {
        constructor(onChange) {
            this.diagram = new Diagram_1.Diagram();
            this._onChange = onChange;
            this._overlay = document.getElementById("diagram-editor");
            this._canvas = document.getElementById("diagram-canvas");
            this._hint = document.getElementById("diagram-hint");
            this._buttons = {
                undo: document.getElementById("diagram-undo"),
                alternate: document.getElementById("diagram-alternate"),
                mirror: document.getElementById("diagram-mirror"),
                fit: document.getElementById("diagram-fit"),
            };
            this._drawing = false;
            this._cursor = null;
            this._press = null;
            this._lastClick = null;
            this._history = [];
            this._view = { scale: 1, x: 0, y: 0 };
            this._message = "";
            this._active = false;
        }
        initCallback() {
            this._canvas.addEventListener("mousedown", (event) => { this.mouseDown(event); });
            document.addEventListener("mousemove", (event) => { this.mouseMove(event); });
            document.addEventListener("mouseup", (event) => { this.mouseUp(event); });
            document.addEventListener("keydown", (event) => { this.keyDown(event); });
            this._canvas.addEventListener("wheel", (event) => { this.wheel(event); }, { passive: false });
            this._buttons.undo.addEventListener("click", () => { this.undo(); });
            this._buttons.alternate.addEventListener("click", () => {
                this.edit(() => { this.diagram.makeAlternating(); });
            });
            this._buttons.mirror.addEventListener("click", () => {
                this.edit(() => { this.diagram.flipAll(); });
            });
            this._buttons.fit.addEventListener("click", () => { this.fitView(); });
            new ResizeObserver(() => { this.draw(); }).observe(this._canvas);
            this.draw();
        }
        Disable(disable) {
            this._active = !disable;
            this._press = null;
            this._overlay.classList.toggle("hidden", disable);
            this.draw();
        }
        clear() {
            this.edit(() => { this.diagram.restore(new Diagram_1.Diagram().save()); });
            this._drawing = false;
            this.draw();
        }
        // ---- changes and undo
        edit(change) {
            const before = this.diagram.save();
            change();
            this.commit(before);
        }
        commit(before) {
            if (this.diagram.save() !== before) {
                this._history.push(before);
                this._onChange();
            }
            this.draw();
        }
        undo() {
            const saved = this._history.pop();
            if (saved === undefined) {
                return;
            }
            this.diagram.restore(saved);
            this._drawing = this._drawing && !this.diagram.closed && !this.diagram.isEmpty;
            this._message = "";
            this._onChange();
            this.draw();
        }
        // Applies a change only if the diagram stays readable.
        tryEdit(change) {
            const before = this.diagram.save();
            change();
            if (!this.diagram.isValid) {
                this.diagram.restore(before);
                this._message = "Too close to another vertex, strand or crossing.";
                this.draw();
                return false;
            }
            this._message = "";
            this.commit(before);
            return true;
        }
        // ---- coordinates
        toScreen(p) {
            return { x: p.x * this._view.scale + this._view.x, y: p.y * this._view.scale + this._view.y };
        }
        toDiagram(p) {
            return { x: (p.x - this._view.x) / this._view.scale, y: (p.y - this._view.y) / this._view.scale };
        }
        position(event) {
            const rect = this._canvas.getBoundingClientRect();
            return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        }
        fitView() {
            const { width, height } = this._canvas.getBoundingClientRect();
            if (this.diagram.vertices.length < 2) {
                this._view = { scale: 1, x: 0, y: 0 };
            }
            else {
                const xs = this.diagram.vertices.map((p) => p.x);
                const ys = this.diagram.vertices.map((p) => p.y);
                const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
                const scale = Math.min(0.6 * width / (right - left || 1), 0.6 * height / (bottom - top || 1), 10);
                this._view = { scale, x: width / 2 - scale * (left + right) / 2, y: height / 2 - scale * (top + bottom) / 2 };
            }
            this.draw();
        }
        pick(at) {
            const near = (p) => Math.hypot(this.toScreen(p).x - at.x, this.toScreen(p).y - at.y);
            let best = { kind: "none" }, least = HitRadius;
            this.diagram.vertices.forEach((v, index) => {
                if (near(v) < least) {
                    least = near(v);
                    best = { kind: "vertex", index };
                }
            });
            if (least < HitRadius) {
                return best;
            }
            for (const crossing of this.diagram.crossings) {
                if (near(crossing.point) < least) {
                    least = near(crossing.point);
                    best = { kind: "crossing", crossing };
                }
            }
            if (least < HitRadius) {
                return best;
            }
            const p = this.toDiagram(at);
            this.diagram.edges.forEach((_, index) => {
                const [a, b] = this.diagram.ends(index);
                const dx = b.x - a.x, dy = b.y - a.y;
                const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
                const point = { x: a.x + t * dx, y: a.y + t * dy };
                if (near(point) < least) {
                    least = near(point);
                    best = { kind: "edge", index, point };
                }
            });
            return best;
        }
        // ---- mouse and keyboard
        mouseDown(event) {
            if (event.button > 1) {
                return;
            }
            event.preventDefault();
            const at = this.position(event);
            const target = this.pick(at);
            this._press = {
                x: at.x, y: at.y, target,
                moved: false,
                pan: event.button === 1 || this._drawing || target.kind !== "vertex",
                before: this.diagram.save(),
            };
        }
        mouseMove(event) {
            if (!this._active) {
                return;
            }
            const at = this.position(event);
            const last = this._cursor ? this.toScreen(this._cursor) : at;
            this._cursor = this.toDiagram(at);
            const press = this._press;
            if (press) {
                if (!press.moved && Math.hypot(at.x - press.x, at.y - press.y) >= ClickDistance) {
                    press.moved = true;
                }
                if (press.moved && press.pan) {
                    this._view.x += at.x - last.x;
                    this._view.y += at.y - last.y;
                    this._cursor = this.toDiagram(at);
                }
                else if (press.moved && press.target.kind === "vertex") {
                    this.diagram.move(press.target.index, this._cursor);
                }
            }
            this.draw();
        }
        mouseUp(event) {
            const press = this._press;
            this._press = null;
            if (!press || !this._active) {
                return;
            }
            if (press.moved) {
                if (!press.pan) {
                    if (this.diagram.isValid) {
                        this._message = "";
                        this.commit(press.before);
                    }
                    else {
                        this.diagram.restore(press.before);
                        this._message = "Too close to another vertex, strand or crossing.";
                    }
                }
                this.draw();
                return;
            }
            if (event.button !== 0) {
                return;
            }
            const last = this._lastClick;
            const double = last !== null && event.timeStamp - last.time < DoubleClickTime
                && Math.hypot(press.x - last.x, press.y - last.y) < ClickDistance;
            this._lastClick = double ? null : { x: press.x, y: press.y, time: event.timeStamp };
            if (this._drawing) {
                this.drawingClick(press);
            }
            else if (double) {
                this.doubleClick(press.target);
            }
            else {
                this.click(press);
            }
            this.draw();
        }
        drawingClick(press) {
            const d = this.diagram;
            if (press.target.kind === "vertex") {
                if (press.target.index === d.vertices.length - 1) {
                    // Clicking the last vertex again, which a double click also does, stops drawing.
                    this.stopDrawing();
                    return;
                }
                if (press.target.index === 0 && d.vertices.length > 2) {
                    if (this.tryEdit(() => { d.close(); })) {
                        this._drawing = false;
                    }
                    return;
                }
            }
            this.tryEdit(() => { d.append(this.toDiagram(press)); });
        }
        click(press) {
            const d = this.diagram;
            const target = press.target;
            this._message = "";
            if (d.isEmpty) {
                this.edit(() => { d.append(this.toDiagram(press)); });
                this._drawing = true;
            }
            else if (target.kind === "crossing") {
                this.edit(() => { d.flip(target.crossing); });
            }
            else if (!d.closed && target.kind === "vertex") {
                if (target.index === 0 && d.vertices.length > 1) {
                    d.reverse();
                    this._drawing = true;
                }
                else if (target.index === d.vertices.length - 1) {
                    this._drawing = true;
                }
            }
        }
        doubleClick(target) {
            const d = this.diagram;
            if (target.kind === "vertex" && d.closed) {
                this.edit(() => { d.cut(target.index); });
                this._drawing = true;
            }
            else if (target.kind === "edge") {
                this.tryEdit(() => { d.subdivide(target.index, target.point); });
            }
        }
        stopDrawing() {
            this._drawing = false;
            this._message = "";
            if (this.diagram.vertices.length === 1) {
                this.edit(() => { this.diagram.removeLast(); });
            }
            this.draw();
        }
        keyDown(event) {
            if (!this._active || this._press) {
                return;
            }
            if (event.key === "Escape" && this._drawing) {
                this.stopDrawing();
            }
            else if (event.key === "Backspace" || event.key === "Delete") {
                event.preventDefault();
                if (this._drawing) {
                    this.edit(() => { this.diagram.removeLast(); });
                    this._drawing = !this.diagram.isEmpty;
                }
                else if (this._cursor) {
                    const target = this.pick(this.toScreen(this._cursor));
                    if (target.kind === "vertex") {
                        this.tryEdit(() => { this.diagram.removeVertex(target.index); });
                    }
                }
                this.draw();
            }
            else if (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                this.undo();
            }
        }
        wheel(event) {
            event.preventDefault();
            const at = this.position(event);
            const fixed = this.toDiagram(at);
            const factor = Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.0015);
            this._view.scale = Math.max(0.1, Math.min(20, this._view.scale * factor));
            this._view.x = at.x - fixed.x * this._view.scale;
            this._view.y = at.y - fixed.y * this._view.scale;
            this.draw();
        }
        // ---- display
        hintText(hover) {
            const d = this.diagram;
            if (this._message) {
                return this._message;
            }
            if (d.isEmpty) {
                return "Click to place the first vertex.";
            }
            if (this._drawing) {
                return d.vertices.length > 2
                    ? "Click to add vertices. Click the first vertex to close the knot. Backspace removes the last one, Esc stops."
                    : "Click to add vertices.";
            }
            if (hover.kind === "crossing") {
                return "Click to switch over and under.";
            }
            if (hover.kind === "vertex") {
                if (d.closed) {
                    return "Drag to move. Double-click to cut here and redraw. Delete removes the vertex.";
                }
                const end = hover.index === 0 || hover.index === d.vertices.length - 1;
                return end ? "Click to continue drawing from here. Drag to move." : "Drag to move. Delete removes the vertex.";
            }
            if (hover.kind === "edge") {
                return "Double-click to add a vertex.";
            }
            return d.closed
                ? "Drag vertices to move them. Click a crossing to switch it. Scroll to zoom, drag the background to pan."
                : "The curve is open. Click one of its ends to continue drawing.";
        }
        draw() {
            const hover = this._cursor ? this.pick(this.toScreen(this._cursor)) : { kind: "none" };
            this._hint.textContent = this.hintText(hover);
            this._buttons.undo.disabled = this._history.length === 0;
            this._buttons.alternate.disabled = !this.diagram.closed || this.diagram.crossings.length === 0;
            this._buttons.mirror.disabled = this.diagram.crossings.length === 0;
            const { width, height } = this._canvas.getBoundingClientRect();
            if (width === 0 || height === 0) {
                return;
            }
            const dpr = window.devicePixelRatio || 1;
            const w = Math.round(width * dpr), h = Math.round(height * dpr);
            if (this._canvas.width !== w || this._canvas.height !== h) {
                this._canvas.width = w;
                this._canvas.height = h;
            }
            const g = this._canvas.getContext("2d");
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, width, height);
            g.lineCap = "round";
            g.lineJoin = "round";
            const d = this.diagram;
            const dragging = this._press !== null && this._press.moved && !this._press.pan;
            const color = dragging && !d.isValid ? InvalidColor : StrandColor;
            // Strands, with a gap where one passes under another.
            d.edges.forEach((_, i) => {
                const [a, b] = d.ends(i).map((p) => this.toScreen(p));
                const length = Math.hypot(b.x - a.x, b.y - a.y);
                const gaps = d.crossings.filter((c) => c.under === i).map((c) => {
                    const [p, q] = d.ends(c.over).map((v) => this.toScreen(v));
                    const sine = Math.abs((b.x - a.x) * (q.y - p.y) - (b.y - a.y) * (q.x - p.x))
                        / (length * Math.hypot(q.x - p.x, q.y - p.y));
                    const half = Math.min(2 * StrandWidth / Math.max(sine, 0.25), 0.4 * length) / length;
                    return [c.tUnder - half, c.tUnder + half];
                }).sort((u, v) => u[0] - v[0]);
                g.strokeStyle = color;
                g.lineWidth = StrandWidth;
                g.beginPath();
                let from = 0;
                for (const [start, end] of gaps.concat([[1, 1]])) {
                    if (start > from) {
                        g.moveTo(a.x + from * (b.x - a.x), a.y + from * (b.y - a.y));
                        g.lineTo(a.x + start * (b.x - a.x), a.y + start * (b.y - a.y));
                    }
                    from = Math.max(from, end);
                }
                g.stroke();
            });
            // The edge that the next click would add.
            if (this._drawing && this._cursor && !d.isEmpty) {
                const a = this.toScreen(d.vertices[d.vertices.length - 1]);
                const b = this.toScreen(this._cursor);
                g.strokeStyle = "rgba(42, 106, 209, 0.45)";
                g.lineWidth = StrandWidth;
                g.setLineDash([6, 8]);
                g.beginPath();
                g.moveTo(a.x, a.y);
                g.lineTo(b.x, b.y);
                g.stroke();
                g.setLineDash([]);
            }
            d.vertices.forEach((v, i) => {
                const p = this.toScreen(v);
                const end = !d.closed && (i === 0 || i === d.vertices.length - 1);
                const hot = hover.kind === "vertex" && hover.index === i;
                g.beginPath();
                g.arc(p.x, p.y, hot ? 7 : 5, 0, 2 * Math.PI);
                g.fillStyle = end ? "white" : color;
                g.fill();
                g.lineWidth = 2;
                g.strokeStyle = color;
                g.stroke();
            });
            if (hover.kind === "crossing" && !this._drawing) {
                const p = this.toScreen(hover.crossing.point);
                g.beginPath();
                g.arc(p.x, p.y, 14, 0, 2 * Math.PI);
                g.lineWidth = 1.5;
                g.strokeStyle = "#666666";
                g.stroke();
            }
            this._canvas.style.cursor = hover.kind === "none" ? (this._drawing || d.isEmpty ? "crosshair" : "grab") : "pointer";
        }
    }
    exports.DiagramEditor = DiagramEditor;
});
// Lays out a closed knot diagram by circle packing. The diagram cuts the plane into faces, which are
// triangulated; every vertex of the triangulation gets a circle, and circles joined by an edge touch.
// The radii come from the iteration of Collins and Stephenson, "A circle packing algorithm" (2003).
define("libs/diagram/CirclePacking", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.packDiagram = void 0;
    const ArcPoints = 2; // circles along the arc between two crossings
    const LoopPoints = 6; // the same for an arc that returns to its own crossing
    const Tolerance = 1e-8;
    const MaxSweeps = 20000;
    const PreferDrawn = 2; // how much better another outer face has to be than the drawn one
    // Radii for a triangulated disc. Angles add up to 2 pi inside, and to those of a regular polygon on
    // the boundary.
    function packRadii(count, triangles, boundary) {
        const petals = Array.from({ length: count }, () => []);
        for (const [a, b, c] of triangles) {
            petals[a].push(b, c);
            petals[b].push(c, a);
            petals[c].push(a, b);
        }
        const aim = new Float64Array(count).fill(2 * Math.PI);
        for (const v of boundary) {
            aim[v] = Math.PI * (1 - 2 / boundary.length);
        }
        const r = new Float64Array(count).fill(1);
        for (let sweep = 0; sweep < MaxSweeps; sweep++) {
            let worst = 0;
            for (let v = 0; v < count; v++) {
                const around = petals[v], k = around.length / 2;
                if (k === 0) {
                    continue;
                }
                let angle = 0;
                for (let i = 0; i < around.length; i += 2) {
                    const p = r[around[i]], q = r[around[i + 1]];
                    angle += 2 * Math.asin(Math.min(1, Math.sqrt(p * q / ((r[v] + p) * (r[v] + q)))));
                }
                worst = Math.max(worst, Math.abs(angle - aim[v]));
                // Replace the neighbours by k equal circles with the same total angle, then solve for r[v].
                const now = Math.sin(angle / (2 * k)), then = Math.sin(aim[v] / (2 * k));
                r[v] *= now / (1 - now) * (1 - then) / then;
            }
            if (worst < Tolerance) {
                break;
            }
        }
        return r;
    }
    // Places the circles one triangle at a time. Every triangle is listed anticlockwise.
    function placeCenters(r, triangles) {
        const across = new Map();
        triangles.forEach((t, i) => {
            for (let k = 0; k < 3; k++) {
                across.set(t[k] + "," + t[(k + 1) % 3], i);
            }
        });
        const at = new Array(r.length);
        const [a, b] = triangles[0];
        at[a] = { x: 0, y: 0 };
        at[b] = { x: r[a] + r[b], y: 0 };
        const seen = new Set([0]);
        const queue = [0];
        for (let head = 0; head < queue.length; head++) {
            const t = triangles[queue[head]];
            for (let k = 0; k < 3; k++) {
                const u = t[k], v = t[(k + 1) % 3], w = t[(k + 2) % 3];
                const p = at[u], q = at[v];
                if (p && q && !at[w]) {
                    const uv = r[u] + r[v], uw = r[u] + r[w], vw = r[v] + r[w];
                    const c = Math.max(-1, Math.min(1, (uv * uv + uw * uw - vw * vw) / (2 * uv * uw)));
                    const s = Math.sqrt(1 - c * c);
                    const dx = (q.x - p.x) / uv, dy = (q.y - p.y) / uv;
                    at[w] = { x: p.x + uw * (dx * c - dy * s), y: p.y + uw * (dx * s + dy * c) };
                }
            }
            for (let k = 0; k < 3; k++) {
                const next = across.get(t[(k + 1) % 3] + "," + t[k]);
                if (next !== undefined && !seen.has(next)) {
                    seen.add(next);
                    queue.push(next);
                }
            }
        }
        return at.map((p) => p || { x: 0, y: 0 });
    }
    // Triangulates the disc left by removing one face. Faces are walks with the face on the left.
    function triangulate(count, faces, outer) {
        const triangles = [];
        let boundary = [];
        faces.forEach((walk, f) => {
            // A face can touch the same crossing twice. A ring of new vertices keeps the edges distinct.
            if (new Set(walk).size < walk.length) {
                const ring = walk.map(() => count++);
                walk.forEach((v, i) => {
                    const j = (i + 1) % walk.length;
                    triangles.push([v, walk[j], ring[j]], [v, ring[j], ring[i]]);
                });
                walk = ring;
            }
            if (f === outer) {
                boundary = walk;
            }
            else {
                const middle = count++;
                walk.forEach((v, i) => { triangles.push([v, walk[(i + 1) % walk.length], middle]); });
            }
        });
        return { count, triangles, boundary };
    }
    function signedArea(polygon) {
        return polygon.reduce((sum, p, i) => {
            const q = polygon[(i + 1) % polygon.length];
            return sum + (p.x * q.y - p.y * q.x) / 2;
        }, 0);
    }
    // Turns the layout so that its crossings line up with the drawn ones as well as possible.
    function alignTo(drawn, circles) {
        const mean = (list) => ({
            x: list.reduce((s, p) => s + p.x, 0) / list.length,
            y: list.reduce((s, p) => s + p.y, 0) / list.length,
        });
        const placed = drawn.map((_, k) => circles[k].center);
        const a = mean(drawn), b = mean(placed);
        let along = 0, across = 0;
        drawn.forEach((p, k) => {
            const q = placed[k];
            along += (q.x - b.x) * (p.x - a.x) + (q.y - b.y) * (p.y - a.y);
            across += (q.x - b.x) * (p.y - a.y) - (q.y - b.y) * (p.x - a.x);
        });
        const angle = Math.atan2(across, along), c = Math.cos(angle), s = Math.sin(angle);
        return circles.map(({ center, radius }) => {
            const x = center.x - b.x, y = center.y - b.y;
            return { center: { x: c * x - s * y, y: s * x + c * y }, radius };
        });
    }
    // Packs a closed diagram with at least one crossing. Circles 0, 1, ... belong to its crossings.
    function packDiagram(diagram) {
        const crossings = diagram.crossings;
        const visits = diagram.visits();
        const arcs = visits.length;
        const index = new Map();
        crossings.forEach((c, k) => { index.set(c, k); });
        const node = visits.map((v) => index.get(v.crossing));
        // Arc k runs from visit k to visit k + 1. Its circles are numbered after the crossings.
        let count = crossings.length;
        const along = visits.map((_, k) => {
            const points = node[k] === node[(k + 1) % arcs] ? LoopPoints : ArcPoints;
            return Array.from({ length: points }, () => count++);
        });
        // Half-edge 2k leaves visit k along arc k, and half-edge 2k + 1 leaves visit k + 1 backwards.
        // turn[h] is the next half-edge anticlockwise around the crossing that h leaves.
        const turn = new Array(2 * arcs);
        crossings.forEach((c, k) => {
            const over = visits.findIndex((v, i) => node[i] === k && v.over);
            const under = visits.findIndex((v, i) => node[i] === k && !v.over);
            const direction = (e) => {
                const [a, b] = diagram.ends(e);
                return { x: b.x - a.x, y: a.y - b.y };
            };
            const o = direction(c.over), u = direction(c.under);
            const out = (v) => 2 * v, back = (v) => 2 * ((v + arcs - 1) % arcs) + 1;
            const around = u.x * o.y - u.y * o.x > 0
                ? [out(under), out(over), back(under), back(over)]
                : [out(under), back(over), back(under), out(over)];
            around.forEach((h, i) => { turn[h] = around[(i + 1) % 4]; });
        });
        const before = (h) => {
            let g = h;
            while (turn[g] !== h) {
                g = turn[g];
            }
            return g;
        };
        const bend = visits.map((v, k) => {
            // The drawn corners of arc k, for telling which face is the outer one.
            const w = visits[(k + 1) % arcs], n = diagram.vertices.length;
            const from = Math.min(Math.floor(v.at), n - 1), span = (w.at - v.at + n) % n || n;
            const corners = [];
            for (let i = from + 1; i < v.at + span; i++) {
                corners.push(diagram.vertices[i % n]);
            }
            return corners;
        });
        const faces = [];
        const areas = [];
        const used = new Set();
        for (let start = 0; start < 2 * arcs; start++) {
            if (used.has(start)) {
                continue;
            }
            const walk = [], outline = [];
            let h = start;
            do {
                used.add(h);
                const k = h >> 1, forward = h % 2 === 0;
                const from = forward ? k : (k + 1) % arcs;
                walk.push(node[from], ...(forward ? along[k] : along[k].slice().reverse()));
                outline.push(visits[from].crossing.point, ...(forward ? bend[k] : bend[k].slice().reverse()));
                h = before(h ^ 1);
            } while (h !== start);
            faces.push(walk);
            areas.push(-signedArea(outline));
        }
        // With faces on the left, only the outer face runs clockwise.
        const drawn = areas.indexOf(Math.min(...areas));
        const candidates = faces.map((_, f) => f).filter((f) => f !== drawn)
            .sort((f, g) => faces[g].length - faces[f].length).slice(0, 2);
        let best = [], bestScore = 0;
        for (const outer of [drawn].concat(candidates)) {
            const disc = triangulate(count, faces, outer);
            const radius = packRadii(disc.count, disc.triangles, disc.boundary);
            const centers = placeCenters(radius, disc.triangles);
            const xs = centers.map((p) => p.x), ys = centers.map((p) => p.y);
            const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
            const score = Math.min(...crossings.map((_, k) => radius[k])) / size * (outer === drawn ? PreferDrawn : 1);
            if (score > bestScore) {
                bestScore = score;
                best = centers.map((center, v) => ({ center, radius: radius[v] }));
            }
        }
        const path = [];
        visits.forEach((v, k) => {
            path.push({ circle: node[k], side: v.over ? 1 : -1 });
            along[k].forEach((circle) => { path.push({ circle, side: 0 }); });
        });
        return { circles: alignTo(crossings.map((c) => ({ x: c.point.x, y: -c.point.y })), best), path };
    }
    exports.packDiagram = packDiagram;
});
// Gradient flow of O'Hara's knot energy with exponent 5/2 on a closed polygon with equal edges:
//
//     E = sum over pairs of corners of  l^2 (1/|x - y|^a - 1/d(x, y)^a) L^(a - 2),   a = 5/2,
//
// where l is the edge length, L the total length and d the distance along the knot. The last factor
// makes E independent of scale. L is kept fixed, so only the first term changes.
//
// The gradient of this energy behaves like a derivative of order a + 1, so plain descent would need
// tiny steps. Each step instead divides the k-th Fourier mode of the gradient by k^(a + 1), and moves
// only in directions that keep the edge lengths to first order.
define("libs/diagram/EnergyFlow", ["require", "exports", "gl-matrix"], function (require, exports, gl_matrix_3) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resample = exports.EnergyFlow = void 0;
    const Exponent = 2.5;
    const Skip = 3; // corners this close along the knot do not interact
    const LengthTolerance = 1e-7;
    const SafeFraction = 0.9;
    const MostMotion = 0.002; // the furthest a corner moves in one step, as a fraction of the length
    const Window = 30; // steps to look back when deciding whether the knot has settled
    const SettledDrop = 2e-4; // relative energy drop over the window that counts as settled
    // Distance between the segments that start at corners i and j.
    function edgeDistance(x, n, i, j) {
        const a = 3 * i, b = 3 * ((i + 1) % n), c = 3 * j, d = 3 * ((j + 1) % n);
        const ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2];
        const vx = x[d] - x[c], vy = x[d + 1] - x[c + 1], vz = x[d + 2] - x[c + 2];
        const wx = x[a] - x[c], wy = x[a + 1] - x[c + 1], wz = x[a + 2] - x[c + 2];
        const uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz;
        const uw = ux * wx + uy * wy + uz * wz, vw = vx * wx + vy * wy + vz * wz;
        const clamp = (t) => Math.max(0, Math.min(1, t));
        const det = uu * vv - uv * uv;
        let s = det > 1e-12 * uu * vv ? clamp((uv * vw - vv * uw) / det) : 0;
        const t = clamp((uv * s + vw) / vv);
        s = clamp((uv * t - uw) / uu);
        return Math.hypot(wx + s * ux - t * vx, wy + s * uy - t * vy, wz + s * uz - t * vz);
    }
    function dot(a, b) {
        let sum = 0;
        for (let i = 0; i < a.length; i++) {
            sum += a[i] * b[i];
        }
        return sum;
    }
    class EnergyFlow {
        constructor(points, corners) {
            const n = corners;
            this._n = n;
            this._x = new Float64Array(3 * n);
            resample(points, n).forEach((p, i) => { this._x.set([p[0], p[1], p[2]], 3 * i); });
            let total = 0;
            for (let i = 0; i < n; i++) {
                total += this.lengthOf(this._x, i);
            }
            this._edge = total / n;
            this._kernel = new Float64Array(n);
            for (let m = 0; m < n; m++) {
                for (let k = 1; k < n; k++) {
                    this._kernel[m] += Math.cos(2 * Math.PI * k * m / n) / Math.pow(Math.min(k, n - k), Exponent + 1);
                }
            }
            this._edgeKernel = this._kernel.map((p, m, all) => 2 * p - all[(m + 1) % n] - all[(m + n - 1) % n]);
            this._renormalising = 0;
            for (let m = Skip + 1; m < n - Skip; m++) {
                this._renormalising += n / 2 * Math.pow(Math.min(m, n - m) * this._edge, -Exponent);
            }
            this._raw = Infinity;
            this._step = -1;
            this._steps = 0;
            this._moved = 0;
            this._history = [];
            this._previous = null;
            // Resampling left the edges slightly unequal.
            const factor = this.factorise(this._x);
            if (factor) {
                this.restoreLengths(this._x, this._x, factor);
            }
            this._raw = this.evaluate(this._x, null);
        }
        get energy() {
            return (this._raw - this._renormalising) * this._edge * this._edge * Math.pow(this.length, Exponent - 2);
        }
        // The share of each corner in the energy, scaled so that the average is the energy.
        get density() {
            const n = this._n, x = this._x, shares = new Float64Array(n);
            for (let i = 0; i < n; i++) {
                for (let j = i + Skip + 1; j < Math.min(n, i + n - Skip); j++) {
                    const dx = x[3 * i] - x[3 * j], dy = x[3 * i + 1] - x[3 * j + 1], dz = x[3 * i + 2] - x[3 * j + 2];
                    const d2 = dx * dx + dy * dy + dz * dz;
                    const term = 1 / (d2 * Math.sqrt(Math.sqrt(d2)));
                    shares[i] += term / 2;
                    shares[j] += term / 2;
                }
            }
            const scale = n * this._edge * this._edge * Math.pow(this.length, Exponent - 2);
            return shares.map((s) => (s - this._renormalising / n) * scale);
        }
        get steps() {
            return this._steps;
        }
        // How far the last step moved the fastest corner, as a fraction of the length.
        get moved() {
            return this._moved / this.length;
        }
        get settled() {
            const last = this._history.length - 1;
            return last >= Window && this._history[last - Window] - this._history[last] < SettledDrop * this._history[last];
        }
        get length() {
            return this._n * this._edge;
        }
        get corners() {
            return this._n;
        }
        get edgeLength() {
            return this._edge;
        }
        get points() {
            return Array.from({ length: this._n }, (_, i) => [this._x[3 * i], this._x[3 * i + 1], this._x[3 * i + 2]]);
        }
        // Smallest distance between two parts of the knot that are at least `apart` of the length from each
        // other along it.
        clearance(apart = 0.05) {
            const n = this._n, x = this._x, gap = Math.max(Skip, Math.round(apart * n));
            let least = Infinity;
            for (let i = 0; i < n; i++) {
                for (let j = i + gap + 1; j < n && j < i + n - gap; j++) {
                    const dx = x[3 * i] - x[3 * j], dy = x[3 * i + 1] - x[3 * j + 1], dz = x[3 * i + 2] - x[3 * j + 2];
                    const reach = least + 2 * this._edge;
                    if (dx * dx + dy * dy + dz * dz < reach * reach) {
                        least = Math.min(least, edgeDistance(x, n, i, j));
                    }
                }
            }
            return least;
        }
        // Moves the knot downhill once. Returns false if no downhill step was found.
        advance() {
            const n = this._n, x = this._x;
            const gradient = new Float64Array(3 * n);
            this.evaluate(x, gradient);
            const factor = this.factorise(x);
            if (!factor) {
                return false;
            }
            // The downhill direction P(g - C^T m), where P smooths, C is the derivative of the edge lengths,
            // and m is chosen so that C applied to the direction is zero.
            const downhill = this.smooth(gradient);
            this.correct(x, downhill, this.stretch(x, downhill), factor, -1);
            const size = dot(gradient, downhill);
            // Conjugate gradients (Polak and Ribiere): keep part of the previous direction.
            let direction = downhill.slice();
            if (this._previous) {
                const { gradient: g, direction: d, size: was } = this._previous;
                const keep = Math.max(0, (size - dot(g, downhill)) / was);
                for (let i = 0; i < 3 * n; i++) {
                    direction[i] += keep * d[i];
                }
                this.correct(x, direction, this.stretch(x, direction), factor, -1);
                if (!(dot(gradient, direction) > 0.1 * size)) {
                    direction = downhill;
                }
            }
            const slope = dot(gradient, direction);
            let fastest = 0;
            for (let i = 0; i < n; i++) {
                fastest = Math.max(fastest, Math.hypot(direction[3 * i], direction[3 * i + 1], direction[3 * i + 2]));
            }
            if (!(slope > 0) || !(fastest > 0)) {
                return false;
            }
            if (this._step < 0) {
                this._step = this._edge / fastest;
            }
            this._step = Math.min(this._step, MostMotion * this.length / fastest);
            for (let attempt = 0; attempt < 40; attempt++, this._step /= 2) {
                const next = x.map((v, i) => v - this._step * direction[i]);
                if (!this.restoreLengths(next, x, factor)) {
                    continue;
                }
                const energy = this.evaluate(next, null);
                if (!(energy < this._raw - 0.1 * this._step * slope) || !this.isSafe(x, next)) {
                    continue;
                }
                this._x = next;
                this._raw = energy;
                this._step *= 1.6;
                this._steps++;
                this._history.push(this.energy);
                this._moved = this._step / 1.6 * fastest;
                this._previous = { gradient, direction, size };
                return true;
            }
            this._step = -1;
            const retry = this._previous !== null;
            this._previous = null;
            return retry && this.advance();
        }
        // Sum of 1/|x - y|^a over the pairs, and its gradient if asked for.
        evaluate(x, gradient) {
            const n = this._n;
            let sum = 0;
            for (let i = 0; i < n; i++) {
                const xi = x[3 * i], yi = x[3 * i + 1], zi = x[3 * i + 2];
                const end = Math.min(n, i + n - Skip);
                let gx = 0, gy = 0, gz = 0;
                for (let j = i + Skip + 1; j < end; j++) {
                    const dx = xi - x[3 * j], dy = yi - x[3 * j + 1], dz = zi - x[3 * j + 2];
                    const d2 = dx * dx + dy * dy + dz * dz;
                    const term = 1 / (d2 * Math.sqrt(Math.sqrt(d2))); // |x - y|^(-5/2)
                    sum += term;
                    if (gradient) {
                        const f = -Exponent * term / d2;
                        gx += f * dx;
                        gy += f * dy;
                        gz += f * dz;
                        gradient[3 * j] -= f * dx;
                        gradient[3 * j + 1] -= f * dy;
                        gradient[3 * j + 2] -= f * dz;
                    }
                }
                if (gradient) {
                    gradient[3 * i] += gx;
                    gradient[3 * i + 1] += gy;
                    gradient[3 * i + 2] += gz;
                }
            }
            return sum;
        }
        lengthOf(x, e) {
            const a = 3 * e, b = 3 * ((e + 1) % this._n);
            return Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]);
        }
        smooth(g) {
            const n = this._n, p = this._kernel, out = new Float64Array(3 * n);
            for (let i = 0; i < n; i++) {
                let a = 0, b = 0, c = 0;
                for (let j = 0; j < n; j++) {
                    const w = p[i >= j ? i - j : j - i];
                    a += w * g[3 * j];
                    b += w * g[3 * j + 1];
                    c += w * g[3 * j + 2];
                }
                out[3 * i] = a;
                out[3 * i + 1] = b;
                out[3 * i + 2] = c;
            }
            return out;
        }
        directions(x) {
            const n = this._n, u = new Float64Array(3 * n);
            for (let e = 0; e < n; e++) {
                const length = this.lengthOf(x, e);
                for (let k = 0; k < 3; k++) {
                    u[3 * e + k] = (x[3 * ((e + 1) % n) + k] - x[3 * e + k]) / length;
                }
            }
            return u;
        }
        // How fast each edge grows when the corners move with velocity v.
        stretch(x, v) {
            const n = this._n, u = this.directions(x), out = new Float64Array(n);
            for (let e = 0; e < n; e++) {
                const f = (e + 1) % n;
                for (let k = 0; k < 3; k++) {
                    out[e] += u[3 * e + k] * (v[3 * f + k] - v[3 * e + k]);
                }
            }
            return out;
        }
        // Cholesky factor of C P C^T at x, or null if it is singular.
        factorise(x) {
            const n = this._n, u = this.directions(x), q = this._edgeKernel;
            const m = new Float64Array(n * n);
            for (let i = 0; i < n; i++) {
                for (let j = 0; j <= i; j++) {
                    m[i * n + j] = q[i - j] * (u[3 * i] * u[3 * j] + u[3 * i + 1] * u[3 * j + 1] + u[3 * i + 2] * u[3 * j + 2]);
                }
                m[i * n + i] *= 1 + 1e-10;
            }
            for (let i = 0; i < n; i++) {
                for (let j = 0; j <= i; j++) {
                    let sum = m[i * n + j];
                    for (let k = 0, a = i * n, b = j * n; k < j; k++) {
                        sum -= m[a + k] * m[b + k];
                    }
                    if (i > j) {
                        m[i * n + j] = sum / m[j * n + j];
                    }
                    else if (sum > 0) {
                        m[i * n + i] = Math.sqrt(sum);
                    }
                    else {
                        return null;
                    }
                }
            }
            return m;
        }
        // Adds sign * P C^T (C P C^T)^-1 change to `target`: the smoothest motion that changes the edge
        // lengths at x by `change`.
        correct(x, target, change, factor, sign) {
            const n = this._n, y = change.slice();
            for (let i = 0; i < n; i++) {
                for (let k = 0; k < i; k++) {
                    y[i] -= factor[i * n + k] * y[k];
                }
                y[i] /= factor[i * n + i];
            }
            for (let i = n - 1; i >= 0; i--) {
                y[i] /= factor[i * n + i];
                for (let k = 0; k < i; k++) {
                    y[k] -= factor[i * n + k] * y[i];
                }
            }
            const u = this.directions(x), force = new Float64Array(3 * n);
            for (let e = 0; e < n; e++) {
                const f = (e + 1) % n;
                for (let k = 0; k < 3; k++) {
                    force[3 * e + k] -= y[e] * u[3 * e + k];
                    force[3 * f + k] += y[e] * u[3 * e + k];
                }
            }
            const move = this.smooth(force);
            for (let i = 0; i < 3 * n; i++) {
                target[i] += sign * move[i];
            }
        }
        // Brings every edge of `next` back to the common length, using the factor computed at `x`.
        restoreLengths(next, x, factor) {
            const at = x.slice();
            let last = Infinity;
            for (let round = 0; round < 25; round++) {
                const missing = new Float64Array(this._n);
                let worst = 0;
                for (let e = 0; e < this._n; e++) {
                    missing[e] = this._edge - this.lengthOf(next, e);
                    worst = Math.max(worst, Math.abs(missing[e]));
                }
                if (worst < LengthTolerance * this._edge) {
                    return true;
                }
                if (!(worst < last)) {
                    return false;
                }
                last = worst;
                this.correct(at, next, missing, factor, 1);
            }
            return false;
        }
        // Whether the straight motion from x to y keeps all pairs of edges apart. Two edges can only meet if
        // some two of their corners move, relative to each other, by at least the distance between them.
        isSafe(x, y) {
            const n = this._n;
            const d = y.map((v, i) => v - x[i]);
            let most = 0;
            for (let i = 0; i < n; i++) {
                most = Math.max(most, Math.hypot(d[3 * i], d[3 * i + 1], d[3 * i + 2]));
            }
            const reach = 2 * most / SafeFraction + 2 * this._edge;
            for (let i = 0; i < n; i++) {
                for (let j = i + 2; j < n && j < i + n - 1; j++) {
                    const dx = x[3 * i] - x[3 * j], dy = x[3 * i + 1] - x[3 * j + 1], dz = x[3 * i + 2] - x[3 * j + 2];
                    if (dx * dx + dy * dy + dz * dz > reach * reach) {
                        continue;
                    }
                    let relative = 0;
                    for (const p of [i, (i + 1) % n]) {
                        for (const q of [j, (j + 1) % n]) {
                            relative = Math.max(relative, Math.hypot(d[3 * p] - d[3 * q], d[3 * p + 1] - d[3 * q + 1], d[3 * p + 2] - d[3 * q + 2]));
                        }
                    }
                    if (relative >= SafeFraction * edgeDistance(x, n, i, j)) {
                        return false;
                    }
                }
            }
            return true;
        }
    }
    exports.EnergyFlow = EnergyFlow;
    // Points equally spaced along a closed polygon.
    function resample(points, count) {
        const n = points.length;
        const starts = [0];
        points.forEach((p, i) => { starts.push(starts[i] + gl_matrix_3.vec3.dist(p, points[(i + 1) % n])); });
        const out = [];
        let e = 0;
        for (let k = 0; k < count; k++) {
            const s = starts[n] * k / count;
            while (e < n - 1 && starts[e + 1] <= s) {
                e++;
            }
            const t = (s - starts[e]) / (starts[e + 1] - starts[e] || 1);
            out.push(gl_matrix_3.vec3.lerp(gl_matrix_3.vec3.create(), points[e], points[(e + 1) % n], t));
        }
        return out;
    }
    exports.resample = resample;
});
// Jones polynomial of a closed polygon in space, used to compare a drawn diagram with the curve
// fitted to it. Equal polynomials do not prove that two knots are the same; different ones prove
// that they are not.
define("libs/diagram/KnotType", ["require", "exports", "gl-matrix"], function (require, exports, gl_matrix_4) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.jonesPolynomial = exports.bestSide = exports.jonesFromBestSide = exports.typeTwoInvariant = void 0;
    const MaxCrossings = 60;
    const MaxStates = 20000;
    const Views = 24;
    function addScaled(target, p, shift, scale) {
        p.forEach((c, e) => {
            const sum = (target.get(e + shift) || 0) + scale * c;
            if (sum === 0) {
                target.delete(e + shift);
            }
            else {
                target.set(e + shift, sum);
            }
        });
    }
    // Multiplies by the value of a loop, -A^2 - A^-2.
    function timesLoop(p) {
        const r = new Map();
        addScaled(r, p, 2, -1);
        addScaled(r, p, -2, -1);
        return r;
    }
    // Planar diagram code of the projection to the xy-plane. Crossings are [a, b, c, d], anticlockwise
    // from the incoming lower strand.
    function planarDiagram(points) {
        const gauss = gaussCode(points);
        if (!gauss) {
            return null;
        }
        const { hits, signs } = gauss;
        const arcs = hits.length;
        const incoming = signs.map(() => ({ over: 0, under: 0 }));
        hits.forEach((h, k) => {
            incoming[h.index][h.over ? "over" : "under"] = k;
        });
        const crossings = signs.map((sign, k) => {
            const { over, under } = incoming[k];
            const overOut = (over + 1) % arcs, underOut = (under + 1) % arcs;
            return sign > 0 ? [under, overOut, underOut, over] : [under, over, underOut, overOut];
        });
        return { crossings, writhe: signs.reduce((s, x) => s + x, 0) };
    }
    // Crossings of the projection to the xy-plane, in the order in which the curve passes them.
    function gaussCode(points) {
        const n = points.length;
        const hits = [];
        const signs = [];
        for (let i = 0; i < n; i++) {
            const a = points[i], b = points[(i + 1) % n];
            const rx = b[0] - a[0], ry = b[1] - a[1];
            for (let j = i + 2; j < n; j++) {
                if (i === 0 && j === n - 1) {
                    continue;
                }
                const c = points[j], d = points[(j + 1) % n];
                const sx = d[0] - c[0], sy = d[1] - c[1];
                const det = rx * sy - ry * sx;
                if (det === 0) {
                    continue;
                }
                const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / det;
                const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / det;
                if (t < 0 || t >= 1 || u < 0 || u >= 1) {
                    continue;
                }
                const iOver = a[2] + t * (b[2] - a[2]) > c[2] + u * (d[2] - c[2]);
                hits.push({ at: i + t, index: signs.length, over: iOver });
                hits.push({ at: j + u, index: signs.length, over: !iOver });
                signs.push((iOver ? det : -det) > 0 ? 1 : -1);
                if (signs.length > MaxCrossings) {
                    return null;
                }
            }
        }
        hits.sort((p, q) => p.at - q.at);
        return { hits, signs };
    }
    // The type-2 invariant, which is the z^2 coefficient of the Conway polynomial, by the formula of Polyak
    // and Viro: add up the products of signs over pairs of crossings passed in the order
    // A under, B over, A over, B under. Returns null if the projection is too complicated.
    function typeTwoInvariant(points) {
        const gauss = gaussCode(points);
        if (!gauss) {
            return null;
        }
        const over = [], under = [];
        gauss.hits.forEach((h, k) => { (h.over ? over : under)[h.index] = k; });
        let sum = 0;
        gauss.signs.forEach((s, a) => {
            gauss.signs.forEach((t, b) => {
                if (under[a] < over[b] && over[b] < over[a] && over[a] < under[b]) {
                    sum += s * t;
                }
            });
        });
        return sum;
    }
    exports.typeTwoInvariant = typeTwoInvariant;
    // Joins arc ends x and y in a partial matching. Returns true if that closes a loop.
    function join(m, x, y) {
        if (x === y || m.get(x) === y) {
            m.delete(x);
            m.delete(y);
            return true;
        }
        const farX = m.has(x) ? m.get(x) : x;
        const farY = m.has(y) ? m.get(y) : y;
        m.delete(x);
        m.delete(y);
        m.set(farX, farY);
        m.set(farY, farX);
        return false;
    }
    // Number of crossings seen along the z-axis.
    function countCrossings(points) {
        const gauss = gaussCode(points);
        return gauss ? gauss.signs.length : Infinity;
    }
    // The same as jonesPolynomial, but looks at the curve from the side that shows the fewest crossings.
    // Suits a curve that may be flat or tangled when seen along the z-axis.
    function jonesFromBestSide(points) {
        return jonesPolynomial(bestSide(points));
    }
    exports.jonesFromBestSide = jonesFromBestSide;
    // Turns a curve so that few crossings show along the z-axis.
    function bestSide(points) {
        let best = points, least = Infinity;
        for (let k = 0; k < Views; k++) {
            // Directions spread evenly over a half sphere; none of them is an axis of symmetry.
            const z = 1 - (k + 0.37) / Views, r = Math.sqrt(1 - z * z), a = 2.399963 * k + 0.29;
            const w = [r * Math.cos(a), r * Math.sin(a), z];
            const u = gl_matrix_4.vec3.normalize(gl_matrix_4.vec3.create(), gl_matrix_4.vec3.cross(gl_matrix_4.vec3.create(), [0.31, 0.95, 0.07], w));
            const v = gl_matrix_4.vec3.cross(gl_matrix_4.vec3.create(), w, u);
            const seen = points.map((p) => [gl_matrix_4.vec3.dot(p, u), gl_matrix_4.vec3.dot(p, v), gl_matrix_4.vec3.dot(p, w)]);
            const count = countCrossings(seen);
            if (count < least) {
                least = count;
                best = seen;
            }
        }
        return best;
    }
    exports.bestSide = bestSide;
    // Returns the polynomial as text, or null if the projection is too complicated to evaluate.
    function jonesPolynomial(points) {
        const pd = planarDiagram(points);
        if (!pd) {
            return null;
        }
        let states = [{ ends: new Map(), poly: new Map([[0, 1]]) }];
        const remaining = pd.crossings.slice();
        const open = new Set();
        while (remaining.length > 0) {
            // Take the crossing with the most arcs already in play, to keep the state list short.
            let best = 0, bestCount = -1;
            remaining.forEach((x, k) => {
                const count = x.filter((arc) => open.has(arc)).length;
                if (count > bestCount) {
                    best = k;
                    bestCount = count;
                }
            });
            const [a, b, c, d] = remaining.splice(best, 1)[0];
            for (const arc of [a, b, c, d]) {
                if (!open.delete(arc)) {
                    open.add(arc);
                }
            }
            const merged = new Map();
            for (const s of states) {
                for (const [p, q, shift] of [[[a, d], [b, c], -1], [[a, b], [c, d], 1]]) {
                    const ends = new Map(s.ends);
                    let poly = s.poly;
                    if (join(ends, p[0], p[1])) {
                        poly = timesLoop(poly);
                    }
                    if (join(ends, q[0], q[1])) {
                        poly = timesLoop(poly);
                    }
                    const key = Array.from(ends).filter(([x, y]) => x < y).sort((u, v) => u[0] - v[0]).join(";");
                    let target = merged.get(key);
                    if (!target) {
                        target = { ends, poly: new Map() };
                        merged.set(key, target);
                    }
                    addScaled(target.poly, poly, shift, 1);
                }
            }
            states = Array.from(merged.values());
            if (states.length > MaxStates) {
                return null;
            }
        }
        // A diagram without crossings is a single loop.
        const bracket = pd.crossings.length === 0 ? timesLoop(states[0].poly) : states[0].poly;
        const result = new Map();
        addScaled(result, bracket, -3 * pd.writhe, pd.writhe % 2 === 0 ? 1 : -1);
        return Array.from(result).sort((p, q) => p[0] - q[0]).map(([e, k]) => k + "A" + e).join(" ");
    }
    exports.jonesPolynomial = jonesPolynomial;
});
// Colours for the points of a knot, as functions of the position along it (0 to 1).
define("libs/knot/Coloring", ["require", "exports", "gl-matrix"], function (require, exports, gl_matrix_5) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.countColors = exports.EnergyScale = exports.Unsure = exports.Gray = void 0;
    exports.Gray = [0.62, 0.63, 0.65];
    exports.Unsure = [1, 0.3, 0.7];
    // Both run from low to high. They keep clear of the orange and purple of the circles as far as possible.
    // The gradient of the energy legend in styles.css uses the same colours.
    const EnergyRamp = [[0.1, 0.2, 0.55], [0.35, 0.4, 0.75], [0.85, 0.3, 0.45], [1, 0.72, 0.1]];
    const CountRamp = [[0.45, 0.82, 0.78], [0.1, 0.58, 0.68], [0.05, 0.3, 0.5], [0.02, 0.08, 0.2]];
    function ramp(colors, t) {
        const s = Math.max(0, Math.min(1, t)) * (colors.length - 1), i = Math.min(colors.length - 2, Math.floor(s));
        return gl_matrix_5.vec3.lerp(gl_matrix_5.vec3.create(), colors[i], colors[i + 1], s - i);
    }
    // Energy density on a logarithmic scale that stays the same while the knot relaxes, so that the
    // knot is seen to cool down.
    class EnergyScale {
        constructor(density) {
            this._high = Math.max(...density);
            this._low = Math.max(Math.min(...density) / 2, this._high / 20);
        }
        // `first` is the position of the first corner along the knot.
        color(density, first = 0) {
            const n = density.length, span = Math.log(this._high / this._low);
            return (param) => {
                const s = (((param - first) % 1) + 1) % 1 * n, i = Math.floor(s) % n;
                const value = density[i] + (s - Math.floor(s)) * (density[(i + 1) % n] - density[i]);
                return ramp(EnergyRamp, Math.log(Math.max(value, this._low) / this._low) / span);
            };
        }
    }
    exports.EnergyScale = EnergyScale;
    // Colours each point by the number of circles that have it as their red point. Where the signed count
    // is not `mu`, some circle was missed, so the number is not known.
    function countColors(frames, mu) {
        const counts = frames.map(({ circles }) => mu === null || circles.reduce((sum, c) => sum + (c.sign || 0), 0) === mu ? circles.length : -1);
        const values = Array.from(new Set(counts.filter((c) => c >= 0))).sort((a, b) => a - b);
        const colors = new Map(values.map((v, i) => [v, ramp(CountRamp, values.length > 1 ? i / (values.length - 1) : 0.4)]));
        return {
            color: (param) => colors.get(counts[Math.round(param * counts.length) % counts.length]) || exports.Unsure,
            legend: values.map((count) => ({ count, color: colors.get(count) })),
            unsure: counts.filter((c) => c < 0).length / counts.length,
        };
    }
    exports.countColors = countColors;
});
define("libs/knot/FourierKnot", ["require", "exports", "gl-matrix", "libs/utils/glUtils"], function (require, exports, gl_matrix_6, glUtils_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FourierKnot = exports.ThinRadius = void 0;
    const pi = Math.PI;
    function cos(t) {
        return Math.cos(t);
    }
    function sin(t) {
        return Math.sin(t);
    }
    const KnotDivision = 600; // cross sections of the tube while the knot moves
    const FineDivision = 2000; // and once it is still, so that colours can follow each frame of circles
    exports.ThinRadius = 0.035;
    class FourierKnot {
        constructor() {
            this._cosCoef = [];
            this._sinCoef = [];
            this._opacity = 1.0;
            this._attributes = {
                aColor: {
                    size: 4,
                    offset: 0,
                    bufferData: new Float32Array(),
                },
                aNormal: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(),
                },
                aPosition: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(),
                },
            };
            this._indices = new Uint16Array();
            this._state = {
                mvp: gl_matrix_6.mat4.create(),
                nm: gl_matrix_6.mat3.create(),
                n: 0,
            };
            this._calculated = false;
            this._intersecting = true;
            this._room = 0;
            this._shape = { curve: () => [0, 0, 0], height: 0, stack: 0 };
            this._radius = exports.ThinRadius;
            this._color = null;
        }
        deleteData() {
            this._calculated = false;
            this._intersecting = true;
            this._cosCoef = [];
            this._sinCoef = [];
        }
        // Whether there is a Fourier series, as opposed to nothing or just points to show.
        get hasCurve() {
            return this._cosCoef.length > 0;
        }
        // Fourier coefficients of a closed polygon, up to the given number of terms, scaled so that the
        // polygon is 10 units across.
        static coefficients(arr, terms) {
            var cosCoef = [];
            var sinCoef = [];
            var len = arr.length;
            var curr;
            var prev;
            var L = 0;
            var maxDist = [0, 0, 0];
            for (let i = 0; i < len; i++) {
                curr = arr[i];
                if (i == 0) {
                    prev = arr[len - 1];
                }
                else {
                    prev = arr[i - 1];
                }
                L += gl_matrix_6.vec3.distance(curr, prev);
                for (let j = 0; j < len; j++) {
                    let temp = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), curr, arr[j]);
                    if (Math.abs(temp[0]) > maxDist[0]) {
                        maxDist[0] = Math.abs(temp[0]);
                    }
                    if (Math.abs(temp[1]) > maxDist[1]) {
                        maxDist[1] = Math.abs(temp[1]);
                    }
                    if (Math.abs(temp[2]) > maxDist[2]) {
                        maxDist[2] = Math.abs(temp[2]);
                    }
                }
            }
            const factor = 10 / Math.max(maxDist[0], maxDist[1], maxDist[2]);
            var a = gl_matrix_6.vec3.create();
            var b = gl_matrix_6.vec3.create();
            var upper_bound = 0;
            var lower_bound;
            var upper_sum = gl_matrix_6.vec3.create();
            var lower_sum = gl_matrix_6.vec3.create();
            for (let n = 1; n <= terms; n++) {
                let cos_coef = gl_matrix_6.vec3.create();
                let sin_coef = gl_matrix_6.vec3.create();
                gl_matrix_6.vec3.zero(cos_coef);
                gl_matrix_6.vec3.zero(sin_coef);
                for (let i = 0; i < len; i++) {
                    curr = arr[i];
                    if (i == 0) {
                        prev = arr[len - 1];
                    }
                    else {
                        prev = arr[i - 1];
                    }
                    lower_bound = upper_bound;
                    upper_bound += gl_matrix_6.vec3.distance(curr, prev);
                    gl_matrix_6.vec3.normalize(a, gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), curr, prev));
                    gl_matrix_6.vec3.scaleAndAdd(b, prev, a, -lower_bound);
                    gl_matrix_6.vec3.add(upper_sum, gl_matrix_6.vec3.add(gl_matrix_6.vec3.create(), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), b, 2 * pi * n * sin(2 * pi * n * upper_bound / L)), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, 2 * pi * n * upper_bound * sin(2 * pi * n * upper_bound / L))), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, L * cos(2 * pi * n * upper_bound / L)));
                    gl_matrix_6.vec3.add(lower_sum, gl_matrix_6.vec3.add(gl_matrix_6.vec3.create(), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), b, 2 * pi * n * sin(2 * pi * n * lower_bound / L)), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, 2 * pi * n * lower_bound * sin(2 * pi * n * lower_bound / L))), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, L * cos(2 * pi * n * lower_bound / L)));
                    gl_matrix_6.vec3.scaleAndAdd(cos_coef, cos_coef, gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), upper_sum, lower_sum), 1 / (2 * pi * pi * n * n));
                    gl_matrix_6.vec3.add(upper_sum, gl_matrix_6.vec3.add(gl_matrix_6.vec3.create(), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), b, -2 * pi * n * cos(2 * pi * n * upper_bound / L)), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, -2 * pi * n * upper_bound * cos(2 * pi * n * upper_bound / L))), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, L * sin(2 * pi * n * upper_bound / L)));
                    gl_matrix_6.vec3.add(lower_sum, gl_matrix_6.vec3.add(gl_matrix_6.vec3.create(), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), b, -2 * pi * n * cos(2 * pi * n * lower_bound / L)), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, -2 * pi * n * lower_bound * cos(2 * pi * n * lower_bound / L))), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), a, L * sin(2 * pi * n * lower_bound / L)));
                    gl_matrix_6.vec3.scaleAndAdd(sin_coef, sin_coef, gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), upper_sum, lower_sum), 1 / (2 * pi * pi * n * n));
                }
                gl_matrix_6.vec3.scale(cos_coef, cos_coef, factor);
                gl_matrix_6.vec3.scale(sin_coef, sin_coef, factor);
                cosCoef.push(cos_coef);
                sinCoef.push(sin_coef);
            }
            return { cos: cosCoef, sin: sinCoef, height: maxDist[2] * factor, factor };
        }
        static evaluate(coef, param) {
            const t = param * 2 * pi;
            const p = [0, 0, 0];
            for (let n = 0; n < coef.cos.length; n++) {
                const c = cos((n + 1) * t);
                const s = sin((n + 1) * t);
                for (let k = 0; k < 3; k++) {
                    p[k] += coef.cos[n][k] * c + coef.sin[n][k] * s;
                }
            }
            return p;
        }
        static sample(coef, count) {
            const points = [];
            for (let i = 0; i < count; i++) {
                points.push(FourierKnot.evaluate(coef, i / count));
            }
            return points;
        }
        // Smallest distance between points of the curve that are at least 1/50 of a turn apart.
        static clearance(points) {
            const gap = Math.round(points.length / 50);
            let least = Infinity;
            for (let i = 0; i < points.length; i++) {
                for (let j = i + gap; j < points.length && j <= i + points.length - gap; j++) {
                    least = Math.min(least, gl_matrix_6.vec3.dist(points[i], points[j]));
                }
            }
            return least;
        }
        calcFourierFromLinked(arr, terms = 6) {
            const coef = FourierKnot.coefficients(arr, terms);
            this._cosCoef = coef.cos;
            this._sinCoef = coef.sin;
            this._shape = { curve: (param) => this.knot(param), height: coef.height, stack: FineDivision };
            this._radius = exports.ThinRadius;
            this._color = null;
            this.buildTube();
            this._intersecting = true;
            this.checkIntersection();
        }
        // Shows a closed curve given by points instead of a Fourier series. It is centred and scaled the
        // same way as the series fitted to those points.
        showPoints(points, color = null) {
            const n = points.length;
            const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
            const center = gl_matrix_6.vec3.create();
            for (const p of points) {
                gl_matrix_6.vec3.min(low, low, p);
                gl_matrix_6.vec3.max(high, high, p);
                gl_matrix_6.vec3.scaleAndAdd(center, center, p, 1 / n);
            }
            const size = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), high, low);
            const factor = 10 / Math.max(size[0], size[1], size[2]);
            const scaled = points.map((p) => gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), p, center), factor));
            const curve = (param) => {
                const s = ((param % 1) + 1) % 1 * n, i = Math.floor(s), t = s - i;
                const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => scaled[(k + n) % n]);
                // Catmull-Rom spline.
                return [0, 1, 2].map((k) => b[k] + t / 2 * (c[k] - a[k]
                    + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))));
            };
            this._shape = { curve, height: size[2] * factor, stack: KnotDivision };
            this._color = color;
            this.buildTube();
        }
        // Shows the same curve with other colours or another thickness.
        restyle(color, radius = exports.ThinRadius) {
            this._color = color;
            this._radius = radius;
            this.buildTube();
        }
        get radius() {
            return this._radius;
        }
        // A thicker tube that still leaves gaps between the strands.
        get thickRadius() {
            return Math.max(exports.ThinRadius, Math.min(0.11, 0.35 * this._room));
        }
        // The distance from the origin to the furthest point.
        get extent() {
            const { curve, stack } = this._shape;
            let most = 0;
            for (let i = 0; i < stack; i += 10) {
                most = Math.max(most, gl_matrix_6.vec3.length(curve(i / stack)));
            }
            return most;
        }
        buildTube() {
            const { curve, height, stack } = this._shape;
            this._calculated = false;
            // var color : vec3 = [50, 105, 205];
            // vec3.scale(color, color, 1/255);
            var maxHeight = height * 1.1;
            if (maxHeight < 0.01) {
                maxHeight = 1;
            }
            const sector = this._radius > 2 * exports.ThinRadius ? 20 : 12;
            var vertices = [];
            var normals = [];
            var colors = [];
            var indices = [];
            var temp = gl_matrix_6.vec3.create();
            var normVec = gl_matrix_6.vec3.create();
            var prevCurvature = [0, 0, 1];
            var t;
            var n1;
            var n2;
            var next = curve(0);
            for (let i = 0; i <= stack; i++) {
                const center = next;
                next = curve((i + 1) / stack);
                t = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), center, next);
                gl_matrix_6.vec3.normalize(t, t);
                n1 = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), prevCurvature, gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), t, gl_matrix_6.vec3.dot(prevCurvature, t)));
                if (gl_matrix_6.vec3.length(n1) < 0.000001) {
                    n1 = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), [0, 1, 0], gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), t, gl_matrix_6.vec3.dot([0, 1, 0], t)));
                    if (gl_matrix_6.vec3.length(n1) < 0.00001) {
                        n1 = [1, 0, 0];
                        n1 = gl_matrix_6.vec3.subtract(gl_matrix_6.vec3.create(), n1, gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), t, gl_matrix_6.vec3.dot(n1, t)));
                    }
                }
                gl_matrix_6.vec3.normalize(n1, n1);
                n2 = gl_matrix_6.vec3.cross(gl_matrix_6.vec3.create(), n1, t);
                gl_matrix_6.vec3.normalize(n2, n2);
                prevCurvature = n1;
                const color = this._color ? this._color(i / stack) : null;
                for (let j = 0; j <= sector; j++) {
                    const u = j / sector;
                    const sector_angle = u * 2 * Math.PI;
                    gl_matrix_6.vec3.add(temp, gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), n1, cos(sector_angle)), gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), n2, sin(sector_angle)));
                    gl_matrix_6.vec3.copy(normVec, temp);
                    gl_matrix_6.vec3.scale(temp, temp, this._radius);
                    gl_matrix_6.vec3.add(temp, temp, center);
                    vertices.push(temp[0], temp[1], temp[2]);
                    normals.push(normVec[0], normVec[1], normVec[2]);
                    if (color) {
                        colors.push(color[0], color[1], color[2], this._opacity);
                    }
                    else {
                        colors.push(0, 0.75 + temp[2] / maxHeight / 2, 0.75 - temp[2] / maxHeight / 2, this._opacity);
                    }
                }
            }
            const vertsPerStack = sector + 1;
            var k1;
            var k2;
            for (let i = 0; i < stack; ++i) {
                k1 = i * vertsPerStack;
                k2 = k1 + vertsPerStack;
                for (let j = 0; j < sector; ++j, ++k1, ++k2) {
                    indices.push(k1, k1 + 1, k2);
                    indices.push(k2, k1 + 1, k2 + 1);
                }
            }
            this._attributes.aColor.bufferData = new Float32Array(colors);
            this._attributes.aNormal.bufferData = new Float32Array(normals);
            this._attributes.aPosition.bufferData = new Float32Array(vertices);
            this._indices = new Uint16Array(indices);
            gl_matrix_6.mat4.identity(this._state.mvp);
            gl_matrix_6.mat3.normalFromMat4(this._state.nm, this._state.mvp);
            this._state.n = this._indices.length;
        }
        // The current knot as a function that later changes do not affect.
        get curve() {
            const coef = { cos: this._cosCoef, sin: this._sinCoef, height: 0, factor: 1 };
            return (param) => FourierKnot.evaluate(coef, param);
        }
        knot(param) {
            return FourierKnot.evaluate({ cos: this._cosCoef, sin: this._sinCoef, height: 0, factor: 1 }, param);
        }
        draw(gl, program) {
            if (!this.calculated) {
                if (this._buffers) {
                    Object.keys(this._buffers).forEach((name) => { gl.deleteBuffer(this._buffers[name]); });
                    gl.deleteBuffer(this._indexBuffer);
                }
                [this._buffers, this._indexBuffer] = glUtils_1.glUtils.initBuffers(gl, program, this._attributes, this._indices);
                this._calculated = true;
            }
            var matWorldUniformLocation = gl.getUniformLocation(program, 'mWorld');
            var uNormalMatrix = gl.getUniformLocation(program, 'uNormalMatrix');
            glUtils_1.glUtils.bindBuffers(gl, program, this._attributes, this._buffers, this._indexBuffer);
            gl.uniformMatrix4fv(matWorldUniformLocation, false, this._state.mvp);
            gl.uniformMatrix3fv(uNormalMatrix, false, this._state.nm);
            gl.drawElements(gl.TRIANGLES, this._state.n, gl.UNSIGNED_SHORT, 0);
        }
        ;
        exportKIArr() {
            var dcosCoef = [];
            var dsinCoef = [];
            var d2cosCoef = [];
            var d2sinCoef = [];
            for (let i = 0; i < this._cosCoef.length; i++) {
                dcosCoef.push(gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), this._sinCoef[i], (i + 1)));
                dsinCoef.push(gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), this._cosCoef[i], -(i + 1)));
                d2cosCoef.push(gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), this._cosCoef[i], -(i + 1) * (i + 1)));
                d2sinCoef.push(gl_matrix_6.vec3.scale(gl_matrix_6.vec3.create(), this._sinCoef[i], -(i + 1) * (i + 1)));
            }
            return [this._cosCoef, this._sinCoef, dcosCoef, dsinCoef, d2cosCoef, d2sinCoef];
        }
        checkIntersection() {
            const points = FourierKnot.sample({ cos: this._cosCoef, sin: this._sinCoef, height: 0, factor: 1 }, KnotDivision * 2);
            this._room = FourierKnot.clearance(points);
            this._intersecting = this._room < 0.05;
        }
        // Whether the curve is close to a round circle. Then every five of its points lie on a common
        // circle, so there are no separate circles to find.
        get isRound() {
            const size = (n) => Math.hypot(gl_matrix_6.vec3.length(this._cosCoef[n]), gl_matrix_6.vec3.length(this._sinCoef[n]));
            const rest = this._cosCoef.slice(1).reduce((sum, _, n) => sum + size(n + 1), 0);
            const c = this._cosCoef[0], s = this._sinCoef[0];
            return Math.max(rest, Math.abs(gl_matrix_6.vec3.length(c) - gl_matrix_6.vec3.length(s)), Math.sqrt(Math.abs(gl_matrix_6.vec3.dot(c, s)))) < 0.02 * size(0);
        }
        get intersecting() {
            return this._intersecting;
        }
        get calculated() {
            return this._calculated;
        }
    }
    exports.FourierKnot = FourierKnot;
});
// From a knot diagram to a curve in space, and from a relaxed curve to the Fourier series that the
// circle finder works on.
define("libs/diagram/Lift", ["require", "exports", "gl-matrix", "libs/diagram/CirclePacking", "libs/diagram/EnergyFlow", "libs/diagram/KnotType", "libs/knot/FourierKnot"], function (require, exports, gl_matrix_7, CirclePacking_1, EnergyFlow_1, KnotType_1, FourierKnot_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.fitCurve = exports.Relaxation = exports.liftDiagram = exports.liftLayout = void 0;
    const SamplesPerCircle = 12;
    const Bump = 0.6; // height at a crossing, as a fraction of the radius of its circle
    const CornerCounts = [160, 200, 260, 340, 440, 560];
    const FinestCorners = 340; // for the last stage
    const FineRoom = 2.5; // wanted room between strands at the end, in edges
    const AdaptEvery = 5; // steps between checks of the number of corners
    // Room between strands, in edges. The energy only sees the corners, so strands closer than one edge
    // could slip in between them.
    const LeastRoom = 1;
    const CoarsenRoom = 1.6;
    const MinTerms = 6;
    const MaxTerms = 32;
    const Samples = 400;
    // How far the Fourier curve may stray, as a fraction of the room between strands.
    const Tolerance = 0.05;
    const LooseTolerance = 0.4;
    // Follows the circles of a layout. In each circle the curve is a parabola between the points where it
    // touches the previous and the next one, and at a crossing it bulges up or down.
    function liftLayout(layout) {
        const stops = layout.path.map((stop) => (Object.assign({ side: stop.side }, layout.circles[stop.circle])));
        const touch = stops.map((a, k) => {
            const b = stops[(k + 1) % stops.length], t = a.radius / (a.radius + b.radius);
            return { x: a.center.x + t * (b.center.x - a.center.x), y: a.center.y + t * (b.center.y - a.center.y) };
        });
        const points = [];
        stops.forEach(({ center, radius, side }, k) => {
            const from = touch[(k + stops.length - 1) % stops.length], to = touch[k];
            for (let i = 0; i < SamplesPerCircle; i++) {
                const t = i / SamplesPerCircle;
                const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
                const height = side * Bump * radius * (1 - Math.cos(2 * Math.PI * t)) / 2;
                points.push([a * from.x + b * center.x + c * to.x, a * from.y + b * center.y + c * to.y, height]);
            }
        });
        return points;
    }
    exports.liftLayout = liftLayout;
    // The drawn diagram as a closed polygon in space, laid out by circle packing.
    function liftDiagram(diagram) {
        if (diagram.crossings.length === 0) {
            return diagram.vertices.map((p) => [p.x, -p.y, 0]);
        }
        return liftLayout((0, CirclePacking_1.packDiagram)(diagram));
    }
    exports.liftDiagram = liftDiagram;
    // A drawn knot on its way to a relaxed shape.
    class Relaxation {
        // Throws an error if the diagram is too complicated.
        constructor(diagram) {
            const points = liftDiagram(diagram);
            const jones = (0, KnotType_1.jonesPolynomial)(points);
            if (jones === null) {
                throw new Error("The diagram has too many crossings.");
            }
            this._jones = jones;
            this._steps = 0;
            this._stopped = false;
            this._refined = false;
            // Fewer corners make faster steps, so take the smallest number that suits the layout.
            let flow = null;
            for (const corners of CornerCounts) {
                const next = new EnergyFlow_1.EnergyFlow(points, corners);
                if ((0, KnotType_1.jonesPolynomial)(next.points) === jones) {
                    flow = next;
                    if (flow.clearance() > LeastRoom * flow.edgeLength) {
                        break;
                    }
                }
            }
            if (!flow) {
                throw new Error("Some strands are too close together.");
            }
            this._flow = flow;
        }
        get flow() {
            return this._flow;
        }
        get jones() {
            return this._jones;
        }
        get steps() {
            return this._steps;
        }
        get settled() {
            return this._stopped || this._flow.settled;
        }
        // Takes one step and returns how far the knot moved, as a fraction of its length.
        advance() {
            if (!this._flow.advance()) {
                this._stopped = true;
                return 0;
            }
            const moved = this._flow.moved;
            this._steps++;
            if (this._flow.settled) {
                this.refine();
            }
            else if (this._steps % AdaptEvery === 0) {
                this.adapt();
            }
            return moved;
        }
        fit() {
            return fitCurve(this._flow.points, this._flow.clearance(), this._jones);
        }
        // Uses fewer corners once the strands have moved apart, and more if they come close.
        adapt() {
            const edge = this._flow.edgeLength, room = this._flow.clearance();
            if (room < LeastRoom * edge) {
                const finer = CornerCounts.find((c) => c > this._flow.corners);
                if (finer) {
                    this.change(finer);
                }
            }
            else if (!this._refined) {
                const coarser = CornerCounts.find((c) => room > CoarsenRoom * this._flow.length / c);
                if (coarser && coarser < this._flow.corners) {
                    this.change(coarser);
                }
            }
        }
        change(corners) {
            const flow = new EnergyFlow_1.EnergyFlow(this._flow.points, corners);
            if ((0, KnotType_1.jonesFromBestSide)(flow.points) === this._jones) {
                this._flow = flow;
            }
        }
        // A knot with many crossings settles with its strands close together, compared to its edges. Then it
        // is given more corners, once, and has to settle again.
        refine() {
            const room = this._flow.clearance();
            const corners = CornerCounts.find((c) => room > FineRoom * this._flow.length / c) || FinestCorners;
            if (!this._refined && corners > this._flow.corners) {
                this._refined = true;
                this.change(Math.min(corners, FinestCorners));
            }
        }
    }
    exports.Relaxation = Relaxation;
    // Finds the fewest Fourier terms that follow a curve closely and keep its Jones polynomial. If none do,
    // takes the closest curve that is not too far off.
    function fitCurve(points, clearance, jones) {
        let loose = null;
        const n = points.length;
        const center = points.reduce((s, p) => gl_matrix_7.vec3.scaleAndAdd(s, s, p, 1 / n), gl_matrix_7.vec3.create());
        for (let terms = MinTerms; terms <= MaxTerms; terms++) {
            const coef = FourierKnot_1.FourierKnot.coefficients(points, terms);
            let worst = 0;
            points.forEach((p, i) => {
                // The coefficients start at the last point of the polygon.
                const q = FourierKnot_1.FourierKnot.evaluate(coef, (i + 1) / n);
                const wanted = gl_matrix_7.vec3.scale(gl_matrix_7.vec3.create(), gl_matrix_7.vec3.subtract(gl_matrix_7.vec3.create(), p, center), coef.factor);
                worst = Math.max(worst, gl_matrix_7.vec3.dist(q, wanted));
            });
            const error = worst / (clearance * coef.factor);
            if (error < (loose ? Math.max(Tolerance, 0.8 * loose.error) : LooseTolerance)
                && (0, KnotType_1.jonesFromBestSide)(FourierKnot_1.FourierKnot.sample(coef, Samples)) === jones) {
                const fit = { terms, error, nodeArr: points };
                if (error < Tolerance) {
                    return fit;
                }
                loose = fit;
            }
        }
        return loose;
    }
    exports.fitCurve = fitCurve;
});
define("libs/objects/Circle", ["require", "exports", "libs/utils/glUtils", "gl-matrix"], function (require, exports, glUtils_2, gl_matrix_8) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CBO = exports.Circle = void 0;
    class Circle {
        constructor(radius = 1, color = [0.5, 0.5, 0.5]) {
            this._CBO = CBO.check(color, radius);
            this._state = {
                center: [0, 0, 0],
                normal: [0, 0, 1],
                radius: radius,
                mvp: gl_matrix_8.mat4.create(),
                nm: gl_matrix_8.mat3.create(),
            };
            gl_matrix_8.mat4.identity(this._state.mvp);
            gl_matrix_8.mat3.normalFromMat4(this._state.nm, this._state.mvp);
        }
        // Functionality
        setCenterNormalRad(center, normal, rad) {
            var ratio;
            ratio = rad / this._state.radius;
            gl_matrix_8.mat4.fromRotationTranslationScale(this._state.mvp, gl_matrix_8.quat.rotationTo(gl_matrix_8.quat.create(), [0, 0, 1], normal), center, [ratio, ratio, ratio]);
            gl_matrix_8.mat3.normalFromMat4(this._state.nm, this._state.mvp);
        }
        draw(gl, program) {
            if (!this._CBO.init) {
                this._CBO.initBuffers(gl, program);
            }
            var matWorldUniformLocation = gl.getUniformLocation(program, 'mWorld');
            var uNormalMatrix = gl.getUniformLocation(program, 'uNormalMatrix');
            this._CBO.bindBuffers(gl, program);
            gl.uniformMatrix4fv(matWorldUniformLocation, false, this._state.mvp);
            gl.uniformMatrix3fv(uNormalMatrix, false, this._state.nm);
            gl.drawElements(gl.TRIANGLES, this._CBO.numVert, gl.UNSIGNED_SHORT, 0);
        }
        ;
    }
    exports.Circle = Circle;
    Circle.CBOList = [];
    ;
    class CBO {
        constructor(color, rad) {
            this._init = false;
            this._color = color;
            this._majorRad = rad;
            var slices = 10;
            var loops = Math.max(Math.min(Math.round(60 * Math.sqrt(rad)), 500), 50);
            var inner_rad = 0.02;
            var outerRad = rad;
            var vertices = [];
            var normals = [];
            var colors = [];
            var indices = [];
            for (let slice = 0; slice <= slices; ++slice) {
                const v = slice / slices;
                const slice_angle = v * 2 * Math.PI;
                const cos_slices = Math.cos(slice_angle);
                const sin_slices = Math.sin(slice_angle);
                const slice_rad = outerRad + inner_rad * cos_slices;
                for (let loop = 0; loop <= loops; ++loop) {
                    //   x=(R+r·cos(v))cos(w)
                    //   y=(R+r·cos(v))sin(w)
                    //             z=r.sin(v)
                    const u = loop / loops;
                    const loop_angle = u * 2 * Math.PI;
                    const cos_loops = Math.cos(loop_angle);
                    const sin_loops = Math.sin(loop_angle);
                    const x = slice_rad * cos_loops;
                    const y = slice_rad * sin_loops;
                    const z = inner_rad * sin_slices;
                    vertices.push(x, y, z);
                    normals.push(cos_loops * cos_slices, sin_loops * cos_slices, sin_slices);
                    colors.push(this._color[0], this._color[1], this._color[2], 1);
                }
            }
            const vertsPerSlice = loops + 1;
            var k1;
            var k2;
            for (let i = 0; i < slices; ++i) {
                k1 = i * vertsPerSlice;
                k2 = k1 + vertsPerSlice;
                for (let j = 0; j < loops; ++j, ++k1, ++k2) {
                    indices.push(k1, k1 + 1, k2);
                    indices.push(k1 + 1, k2 + 1, k2);
                }
            }
            this._attributes = {
                aColor: {
                    size: 4,
                    offset: 0,
                    bufferData: new Float32Array(colors),
                },
                aNormal: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(normals),
                },
                aPosition: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(vertices),
                },
            };
            this._indices = new Uint16Array(indices);
            this._numVert = this._indices.length;
        }
        initBuffers(gl, program) {
            [this._buffers, this._indexBuffer] = glUtils_2.glUtils.initBuffers(gl, program, this._attributes, this._indices);
            this._init = true;
        }
        bindBuffers(gl, program) {
            glUtils_2.glUtils.bindBuffers(gl, program, this._attributes, this._buffers, this._indexBuffer);
        }
        static check(color, rad) {
            var temp;
            var i;
            for (i = 0; i < Circle.CBOList.length; i++) {
                temp = Circle.CBOList[i];
                if ((gl_matrix_8.vec3.dist(temp.color, color) < 0.0001) && (Math.abs(temp.radius - rad) < 0.001)) {
                    return temp;
                }
            }
            const cbo = new CBO(color, rad);
            Circle.CBOList.push(cbo);
            return cbo;
        }
        get color() {
            return this._color;
        }
        get init() {
            return this._init;
        }
        get numVert() {
            return this._numVert;
        }
        get radius() {
            return this._majorRad;
        }
    }
    exports.CBO = CBO;
});
define("libs/objects/Sphere", ["require", "exports", "libs/utils/glUtils", "gl-matrix"], function (require, exports, glUtils_3, gl_matrix_9) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SBO = exports.Sphere = void 0;
    class Sphere {
        constructor(color = [0.10, 0.2, 0.3], rad = 0.1, pos = [0, 0, 0]) {
            this._rad = rad;
            this._SBO = SBO.check(color);
            this._state = {
                position: pos,
                mvp: gl_matrix_9.mat4.create(),
                nm: gl_matrix_9.mat3.create()
            };
            this.updateMat();
        }
        draw(gl, program) {
            if (!this._SBO.init) {
                this._SBO.initBuffers(gl, program);
            }
            var matWorldUniformLocation = gl.getUniformLocation(program, 'mWorld');
            var uNormalMatrix = gl.getUniformLocation(program, 'uNormalMatrix');
            this._SBO.bindBuffers(gl, program);
            gl.uniformMatrix4fv(matWorldUniformLocation, false, this._state.mvp);
            gl.uniformMatrix3fv(uNormalMatrix, false, this._state.nm);
            gl.drawElements(gl.TRIANGLES, this._SBO.numVert, gl.UNSIGNED_SHORT, 0);
        }
        ;
        updateMat() {
            gl_matrix_9.mat4.fromTranslation(this._state.mvp, this._state.position);
            gl_matrix_9.mat4.scale(this._state.mvp, this._state.mvp, [this._rad, this._rad, this._rad]);
            gl_matrix_9.mat3.normalFromMat4(this._state.nm, this._state.mvp);
        }
        get color() {
            return this._SBO.color;
        }
        set radius(rad) {
            this._rad = rad;
            this.updateMat();
        }
        get position() {
            return this._state.position;
        }
        set position(pos) {
            if (!pos) {
                alert("error in Sphere.ts set position");
                return;
            }
            this._state.position = pos;
            this.updateMat();
        }
        changeColor(color) {
            this._SBO = SBO.check(color);
        }
    }
    exports.Sphere = Sphere;
    Sphere.SBOList = [];
    ;
    class SBO {
        constructor(color) {
            this._init = false;
            this._color = color;
            const stackCount = 16;
            const sectorCount = 20;
            const radius = 1;
            let lengthInv = 1.0 / radius;
            let sectorStep = 2 * Math.PI / sectorCount;
            let stackStep = Math.PI / stackCount;
            let sectorAngle, stackAngle;
            var vertices = [];
            var normals = [];
            var colors = [];
            var indices = [];
            var xy;
            var z;
            var x;
            var y;
            for (let i = 0; i <= stackCount; ++i) {
                stackAngle = Math.PI / 2 - i * stackStep; // starting from pi/2 to -pi/2
                xy = radius * Math.cos(stackAngle); // r * cos(u)
                z = radius * Math.sin(stackAngle); // r * sin(u)
                // add (sectorCount+1) vertices per stack
                // the first and last vertices have same position and normal, but different tex coords
                for (let j = 0; j <= sectorCount; ++j) {
                    sectorAngle = j * sectorStep;
                    x = xy * Math.cos(sectorAngle);
                    y = xy * Math.sin(sectorAngle);
                    vertices.push(x, y, z);
                    normals.push(x * lengthInv, y * lengthInv, z * lengthInv);
                    colors.push(this._color[0], this._color[1], this._color[2], 1);
                }
            }
            var k1;
            var k2;
            for (let i = 0; i < stackCount; ++i) {
                k1 = i * (sectorCount + 1);
                k2 = k1 + sectorCount + 1;
                for (let j = 0; j < sectorCount; ++j, ++k1, ++k2) {
                    // 2 triangles per sector excluding 1st and last stacks
                    if (i != 0) {
                        // this.addIndices(kk, k1, k2, k1+1);  // k1---k2---k1+1
                        // kk += 3;
                        indices.push(k1, k2, k1 + 1);
                    }
                    if (i != (stackCount - 1)) {
                        // this.addIndices(kk, k1+1, k2, k2+1);// k1+1---k2---k2+1
                        // kk += 3;
                        indices.push(k1 + 1, k2, k2 + 1);
                    }
                }
            }
            this._attributes = {
                aColor: {
                    size: 4,
                    offset: 0,
                    bufferData: new Float32Array(colors),
                },
                aPosition: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(vertices),
                },
                aNormal: {
                    size: 3,
                    offset: 0,
                    bufferData: new Float32Array(normals),
                },
            };
            this._indices = new Uint16Array(indices);
            this._numVert = this._indices.length;
        }
        initBuffers(gl, program) {
            [this._buffers, this._indexBuffer] = glUtils_3.glUtils.initBuffers(gl, program, this._attributes, this._indices);
            this._init = true;
        }
        bindBuffers(gl, program) {
            glUtils_3.glUtils.bindBuffers(gl, program, this._attributes, this._buffers, this._indexBuffer);
        }
        static check(color) {
            var temp;
            var i;
            for (i = 0; i < Sphere.SBOList.length; i++) {
                temp = Sphere.SBOList[i];
                if (gl_matrix_9.vec3.dist(temp.color, color) < 0.0001) {
                    return temp;
                }
            }
            const sbo = new SBO(color);
            Sphere.SBOList.push(sbo);
            return sbo;
        }
        get color() {
            return this._color;
        }
        get init() {
            return this._init;
        }
        get numVert() {
            return this._numVert;
        }
    }
    exports.SBO = SBO;
});
define("libs/controls/Overlay", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DropDown = exports.Loader = void 0;
    class Loader {
        constructor() {
            this._loader = document.getElementById("loader");
            this._text = document.getElementById("loader text");
            this._quit = document.getElementById("quit");
            this._doubleCheck = {
                overlay: document.getElementById("double check"),
                confirm: document.getElementById("confirm"),
                cancel: document.getElementById("cancel"),
            };
            this._cancel = false;
        }
        initCallback() {
            this._quit.addEventListener('click', () => { this.quitBtnResponse(); });
            this._doubleCheck.confirm.addEventListener('click', () => { this.confirmBtnResponse(); });
            this._doubleCheck.cancel.addEventListener('click', () => { this.cancelBtnResponse(); });
        }
        quitBtnResponse() {
            this._doubleCheck.overlay.classList.toggle('hidden', false);
        }
        confirmBtnResponse() {
            this._doubleCheck.overlay.classList.toggle('hidden', true);
            this._cancel = true;
        }
        cancelBtnResponse() {
            this._doubleCheck.overlay.classList.toggle('hidden', true);
            this._cancel = false;
        }
        load(bool) {
            this.text = "";
            this._loader.classList.toggle('hidden', !bool);
            this._doubleCheck.overlay.classList.toggle('hidden', true);
            this._cancel = false;
        }
        set text(text) {
            this._text.textContent = text;
        }
        get cancel() {
            return this._cancel;
        }
        static timeout(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    }
    exports.Loader = Loader;
    class DropDown {
        constructor(idName, initvalue = 0) {
            this._resetValue = initvalue;
            this._value = initvalue;
            const dropdown = document.getElementById(idName);
            this._button = dropdown.querySelector(".dropbtn");
            this._button.addEventListener('focus', () => { this._overlay.classList.toggle('hidden', false); });
            this._button.addEventListener('blur', () => { this._overlay.classList.toggle('hidden', true); });
            this._overlay = dropdown.querySelector(".content");
            this._resetStr = this._button.textContent ? this._button.textContent : "";
            const elements = dropdown.querySelectorAll(".element");
            this._element = [];
            for (let i = 0; i < elements.length; i++) {
                let temp = elements[i];
                this._element.push(temp);
                temp.addEventListener('mousedown', () => {
                    this.value = Number(temp.getAttribute("value"));
                    this._overlay.classList.toggle('hidden', true);
                    this._button.textContent = temp.textContent;
                });
            }
            this.reset();
        }
        reset() {
            this.value = this._resetValue;
            this._overlay.classList.toggle('hidden', true);
            this._button.textContent = this._resetStr;
        }
        set value(val) {
            val = val ? val : this._resetValue;
            this._value = val;
        }
        get value() {
            return this._value;
        }
    }
    exports.DropDown = DropDown;
});
// The sign of a circle through five points of a knot, as it counts towards mu, the type-2 invariant.
//
// Fix the red point and let the other four move. The five points lie on a circle when inversion in
// the red point puts the other four on a line, which is four equations in four unknowns. The sign of a
// circle is the sign of the Jacobian determinant of those equations. It is the local degree of the map
// that takes a circle to its red point, so the signs add up to the same number at every red point.
define("libs/knot/Sign", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.followCircle = exports.circleSign = void 0;
    // gl-matrix makes single precision vectors, which are too coarse here, so these work on plain arrays.
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const add = (a, b, scale) => [a[0] + scale * b[0], a[1] + scale * b[1], a[2] + scale * b[2]];
    const unitCross = (a, b) => {
        const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const length = Math.sqrt(dot(c, c));
        return [c[0] / length, c[1] / length, c[2] / length];
    };
    const Step = 1e-5;
    const MaxRounds = 20;
    const MostStep = 0.005; // along the knot, in one round of Newton's method
    const LeastGap = 0.0005; // between two of the five points
    // With this choice the trefoil counts +1 and the figure eight -1.
    const Convention = -1;
    // Row reduces four equations in four unknowns with a right-hand side. Returns the determinant and the
    // solution.
    function solve(m) {
        let det = 1;
        for (let c = 0; c < 4; c++) {
            let p = c;
            for (let r = c + 1; r < 4; r++) {
                if (Math.abs(m[r][c]) > Math.abs(m[p][c])) {
                    p = r;
                }
            }
            if (m[p][c] === 0) {
                return { det: 0, x: [0, 0, 0, 0] };
            }
            if (p !== c) {
                [m[p], m[c]] = [m[c], m[p]];
                det = -det;
            }
            det *= m[c][c];
            for (let r = 0; r < 4; r++) {
                if (r !== c) {
                    const f = m[r][c] / m[c][c];
                    for (let k = c; k < 5; k++) {
                        m[r][k] -= f * m[c][k];
                    }
                }
            }
        }
        return { det, x: m.map((row, i) => row[4] / row[i]) };
    }
    // The Jacobian of the four equations at a circle, solved for how fast the other points move when the
    // red point moves at unit speed, and for the Newton step towards an exact circle. `red` and `others` are positions along the knot, from 0 to 1; the
    // others are returned in the order in which the knot passes them after the red point.
    function linearise(curve, red, others) {
        const after = others.map((t) => (((t - red) % 1) + 1) % 1).sort((s, t) => s - t).map((t) => red + t);
        const invert = (pole, t) => {
            const d = add(curve(t), pole, -1);
            return add([0, 0, 0], d, 1 / dot(d, d));
        };
        const q = after.map((t) => invert(curve(red), t));
        // On a pentagram the second and third points go to the ends of the row of four. The equations say
        // how far the first and the last are off the line through those two.
        const line = add(q[2], q[1], -1);
        const e1 = unitCross(line, line[0] * line[0] < 0.4 * dot(line, line) ? [1, 0, 0] : [0, 1, 0]);
        const e2 = unitCross(line, e1);
        const share = [0, 3].map((k) => dot(add(q[k], q[1], -1), line) / dot(line, line));
        const equations = (r, t) => {
            const pole = curve(r), p = t.map((x) => invert(pole, x)), values = [];
            [0, 3].forEach((k, i) => {
                const off = add(add(p[k], p[1], share[i] - 1), p[2], -share[i]);
                values.push(dot(off, e1), dot(off, e2));
            });
            return values;
        };
        const slope = (f) => {
            const up = f(Step), down = f(-Step);
            return up.map((v, i) => (v - down[i]) / (2 * Step));
        };
        const columns = after.map((_, k) => slope((h) => equations(red, after.map((t, i) => i === k ? t + h : t))));
        const solveFor = (right) => solve([0, 1, 2, 3].map((r) => columns.map((c) => c[r]).concat(right[r])));
        const { det, x } = solveFor(slope((h) => equations(red + h, after)).map((v) => -v));
        return { det, after, speeds: x, step: solveFor(equations(red, after).map((v) => -v)).x };
    }
    function circleSign(curve, red, others) {
        return Convention * Math.sign(linearise(curve, red, others).det);
    }
    exports.circleSign = circleSign;
    // Follows a circle while the red point moves by `shift`, and solves for the new circle exactly. Returns
    // the other four points, or null if that fails.
    function followCircle(curve, red, others, shift) {
        const start = linearise(curve, red, others);
        let t = start.after.map((x, i) => x + start.speeds[i] * shift);
        for (let round = 0; round < MaxRounds; round++) {
            const all = [red + shift].concat(t, red + shift + 1);
            if (!all.every((x, i) => i === 0 || x - all[i - 1] > LeastGap)) {
                return null;
            }
            const { after, step } = linearise(curve, red + shift, t);
            const largest = Math.max(...step.map(Math.abs));
            if (!(largest < Infinity)) {
                return null;
            }
            const scale = Math.min(1, MostStep / largest);
            t = after.map((x, i) => x + scale * step[i]);
            if (largest < 1e-8) {
                return t.map((x) => x - Math.floor(x));
            }
        }
        return null;
    }
    exports.followCircle = followCircle;
});
// Positions between two stored animation frames, so that slow playback moves smoothly.
//
// Each circle meets the knot in the red point and four black points. Between frames the black points
// slide along the knot, and the circle is drawn through three of the five points. At a stored frame
// this gives back the stored circle.
define("libs/knot/Tween", ["require", "exports", "gl-matrix", "libs/knot/Sign"], function (require, exports, gl_matrix_10, Sign_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Tween = exports.radiusID = exports.circleRadLimit = void 0;
    const CurveSamples = 2000;
    const MaxOffCircle = 0.01; // how far a point may be from a circle and still belong to it
    const MaxSlide = 0.05; // how far along the knot a point may slide in one frame
    // I created {circleRadLimit} number of circles at load, where each circle has major radius 2^((i-5)/10).
    // This is because when we need to stretch the circles to certain major radius, the minor radius only gets streched
    // at most 2^(1/5). 
    exports.circleRadLimit = 80;
    function radiusID(r) {
        return Math.max(0, Math.min(Math.floor(5 * Math.log2(r)) + 10, exports.circleRadLimit - 1));
    }
    exports.radiusID = radiusID;
    function distToCircle(p, c) {
        const d = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), p, c.center);
        const height = gl_matrix_10.vec3.dot(d, c.normal) / gl_matrix_10.vec3.length(c.normal);
        const inPlane = Math.sqrt(Math.max(0, gl_matrix_10.vec3.squaredLength(d) - height * height));
        return Math.hypot(height, inPlane - c.radius);
    }
    function circleThrough(p, q, r) {
        const a = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), q, p);
        const b = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), r, p);
        const n = gl_matrix_10.vec3.cross(gl_matrix_10.vec3.create(), a, b);
        const n2 = gl_matrix_10.vec3.squaredLength(n);
        if (n2 < 1e-12) {
            return null;
        }
        const offset = gl_matrix_10.vec3.cross(gl_matrix_10.vec3.create(), n, a);
        gl_matrix_10.vec3.scale(offset, offset, gl_matrix_10.vec3.squaredLength(b) / (2 * n2));
        gl_matrix_10.vec3.scaleAndAdd(offset, offset, gl_matrix_10.vec3.cross(gl_matrix_10.vec3.create(), b, n), gl_matrix_10.vec3.squaredLength(a) / (2 * n2));
        const radius = gl_matrix_10.vec3.length(offset);
        return {
            center: gl_matrix_10.vec3.add(gl_matrix_10.vec3.create(), p, offset),
            normal: gl_matrix_10.vec3.normalize(gl_matrix_10.vec3.create(), n),
            radius,
            radID: radiusID(radius),
        };
    }
    class Tween {
        constructor(frames, curve) {
            this._frames = frames;
            this._curve = curve;
            this._samples = [];
            for (let i = 0; i <= CurveSamples; i++) {
                this._samples.push(curve(i / CurveSamples));
            }
            this._last = null;
            this._ahead = null;
            this.addSigns();
        }
        // Older files have no signs.
        addSigns() {
            this._frames.forEach((frame, index) => {
                if (frame.circles.some((c) => c.sign === undefined)) {
                    for (const { circle, params } of this.tracks(index)) {
                        circle.sign = params.length === 4 ? (0, Sign_1.circleSign)(this._curve, index / this._frames.length, params) : 0;
                    }
                }
            });
        }
        // The frame at a position that need not be a whole number. The last frame runs into the first.
        at(position) {
            const index = Math.floor(position);
            const f = position - index;
            if (f < 1e-6) {
                return this._frames[index];
            }
            if (!this._last || this._last.index !== index) {
                this._last = this.match(index);
            }
            const red = this._curve(position / this._frames.length);
            const frame = { redPoints: { position: red }, blackPoints: [], circles: [] };
            const add = (circle, points) => {
                frame.circles.push(circle);
                for (const p of points) {
                    frame.blackPoints.push({ position: p });
                }
            };
            for (const { from, slides } of this._last.pairs) {
                const points = from.params.map((t, i) => this._curve(t + f * slides[i]));
                const circle = this.circle(from, red, points);
                add(circle ? Object.assign(Object.assign({}, circle), { sign: from.circle.sign }) : from.circle, points);
            }
            // Circles that appear or vanish between the two frames stay put in the nearer one.
            for (const track of (f < 0.5 ? this._last.before : this._last.after)) {
                add(track.circle, track.params.map((t) => this._curve(t)));
            }
            return frame;
        }
        // The choice of three points depends only on the stored frame, so the circle does not jump.
        circle(from, red, points) {
            const start = from.params.map((t) => this._curve(t));
            const all = [red].concat(points);
            const initial = [this._curve(this._last.index / this._frames.length)].concat(start);
            let best = [0, 1, 2], most = -1;
            for (let i = 0; i < 5; i++) {
                for (let j = i + 1; j < 5; j++) {
                    for (let k = j + 1; k < 5; k++) {
                        const a = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), initial[j], initial[i]);
                        const b = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), initial[k], initial[i]);
                        const area = gl_matrix_10.vec3.length(gl_matrix_10.vec3.cross(a, a, b));
                        if (area > most) {
                            most = area;
                            best = [i, j, k];
                        }
                    }
                }
            }
            return circleThrough(all[best[0]], all[best[1]], all[best[2]]);
        }
        match(index) {
            const next = (index + 1) % this._frames.length;
            // In normal playback the old "next" frame is the new current one.
            const before = this._ahead && this._ahead.index === index ? this._ahead.tracks : this.tracks(index);
            const after = this.tracks(next);
            this._ahead = { index: next, tracks: after };
            const candidates = [];
            for (const a of before) {
                for (const b of after) {
                    // A circle keeps its sign as it moves.
                    if (a.params.length !== 4 || b.params.length !== 4 || a.circle.sign !== b.circle.sign) {
                        continue;
                    }
                    // A point that passes the start of the knot goes to the other end of the list.
                    for (let shift = 0; shift < 4; shift++) {
                        const slides = a.params.map((t, i) => {
                            const d = b.params[(i + shift) % 4] - t;
                            return d - Math.round(d);
                        });
                        const largest = Math.max(...slides.map(Math.abs));
                        if (largest < MaxSlide) {
                            candidates.push({ a, b, slides, largest });
                        }
                    }
                }
            }
            candidates.sort((p, q) => p.largest - q.largest);
            const pairs = [];
            const used = new Set();
            for (const { a, b, slides } of candidates) {
                if (!used.has(a) && !used.has(b)) {
                    used.add(a);
                    used.add(b);
                    pairs.push({ from: a, slides });
                }
            }
            return {
                index, pairs,
                before: before.filter((t) => !used.has(t)),
                after: after.filter((t) => !used.has(t)),
            };
        }
        // The stored frames do not say which black points lie on which circle, so work it out.
        tracks(index) {
            const frame = this._frames[index];
            const params = frame.blackPoints.map((p) => this.paramOf(p.position));
            return frame.circles.map((circle) => ({
                circle,
                params: frame.blackPoints
                    .map((p, i) => ({ off: distToCircle(p.position, circle), t: params[i] }))
                    .filter((x) => x.off < MaxOffCircle)
                    .sort((x, y) => x.off - y.off)
                    .slice(0, 4)
                    .map((x) => x.t)
                    .sort((x, y) => x - y),
            }));
        }
        // Position along the knot of a point that lies on it.
        paramOf(p) {
            let nearest = 0, least = Infinity;
            for (let i = 0; i < CurveSamples; i++) {
                const a = this._samples[i];
                const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2];
                const gap = x * x + y * y + z * z;
                if (gap < least) {
                    least = gap;
                    nearest = i;
                }
            }
            // Then the closest place on the two segments that meet at that sample.
            let best = 0;
            least = Infinity;
            for (const i of [nearest === 0 ? CurveSamples - 1 : nearest - 1, nearest]) {
                const a = this._samples[i];
                const d = gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), this._samples[i + 1], a);
                const s = Math.max(0, Math.min(1, gl_matrix_10.vec3.dot(gl_matrix_10.vec3.subtract(gl_matrix_10.vec3.create(), p, a), d) / gl_matrix_10.vec3.squaredLength(d)));
                const gap = gl_matrix_10.vec3.squaredDistance(p, gl_matrix_10.vec3.scaleAndAdd(gl_matrix_10.vec3.create(), a, d, s));
                if (gap < least) {
                    least = gap;
                    best = (i + s) / CurveSamples;
                }
            }
            return best;
        }
    }
    exports.Tween = Tween;
});
define("libs/knot/Quintuples", ["require", "exports", "../../shaders/firstCompute.wgsl", "gl-matrix", "libs/objects/Circle", "libs/objects/Sphere", "libs/controls/Overlay", "libs/diagram/KnotType", "libs/knot/Sign", "libs/knot/Tween"], function (require, exports, firstCompute_wgsl_1, gl_matrix_11, Circle_1, Sphere_1, Overlay_1, KnotType_2, Sign_2, Tween_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.WebGPUCalc = exports.Player = exports.Quintuples = void 0;
    firstCompute_wgsl_1 = __importDefault(firstCompute_wgsl_1);
    const GPUloop = 40;
    const pi = Math.PI;
    function cos(t) {
        return Math.cos(t);
    }
    function sin(t) {
        return Math.sin(t);
    }
    // The legend in index.html uses the same colours.
    const SignColors = {
        "1": [0.93, 0.45, 0.02],
        "-1": [0.48, 0.2, 0.8],
        "0": [0.5, 0.5, 0.5],
    };
    const RedRadius = 0.1;
    const BlackRadius = 0.08;
    function mod(n, m) {
        return ((n % m) + m) % m;
    }
    class Quintuples {
        constructor() {
            this._frames = [];
            this._tween = null;
            this._circles = {};
            this._mu = null;
            this._count = document.getElementById("sign-count");
            this._spheres = {
                red: new Sphere_1.Sphere([1, 0, 0], RedRadius),
                black: new Sphere_1.Sphere([0.2, 0.2, 0.2], BlackRadius)
            };
            this._player = new Player();
            this._player.initCallback();
        }
        // The curve is the knot that the frames were computed on.
        setFrames(frames, curve) {
            this._frames = frames;
            this._tween = new Tween_1.Tween(frames, curve);
            this._mu = (0, KnotType_2.typeTwoInvariant)((0, KnotType_2.bestSide)(Array.from({ length: 600 }, (_, i) => curve(i / 600))));
        }
        get frames() {
            return this._frames;
        }
        setFrameData(frames, knotDivision, curve) {
            this.setFrames(frames, curve);
            this.player.Disable(false);
            this.player.max = knotDivision;
            this.player.reset();
        }
        // Calls `beforeCircles` once the black points are drawn, so that the rest can be lit in another way.
        draw(gl, program, beforeCircles = () => { }) {
            if (!this._tween) {
                return;
            }
            var objs = this._tween.at(this._player.position);
            var tempCircle;
            for (let i = 0; i < objs.blackPoints.length; i++) {
                this._spheres.black.position = objs.blackPoints[i].position;
                this._spheres.black.draw(gl, program);
            }
            beforeCircles();
            this._spheres.red.position = objs.redPoints.position;
            this._spheres.red.draw(gl, program);
            for (let i = 0; i < objs.circles.length; i++) {
                tempCircle = objs.circles[i];
                const circle = this.circleFor(tempCircle.sign || 0, tempCircle.radID);
                circle.setCenterNormalRad(tempCircle.center, tempCircle.normal, tempCircle.radius);
                circle.draw(gl, program);
            }
            this.showCount(objs.circles.map((c) => c.sign || 0));
        }
        ;
        advance() {
            if (this._tween && this._player.play) {
                this._player.addFrame();
            }
        }
        // Enlarges the points by the given amount, so that a thicker knot does not hide them.
        set extraRadius(extra) {
            this._spheres.red.radius = RedRadius + extra;
            this._spheres.black.radius = BlackRadius + extra;
        }
        get mu() {
            return this._mu;
        }
        circleFor(sign, radID) {
            const key = sign + "," + radID;
            if (!this._circles[key]) {
                this._circles[key] = new Circle_1.Circle(Math.pow(2, (radID - 10) / 5), SignColors[sign]);
            }
            return this._circles[key];
        }
        showCount(signs) {
            const plus = signs.filter((s) => s > 0).length, minus = signs.filter((s) => s < 0).length;
            const text = `${plus} \u2212 ${minus} = ${String(plus - minus).replace("-", "\u2212")}`
                + (this._mu !== null && plus - minus !== this._mu ? " (some circles missed)" : "");
            if (this._count.textContent !== text) {
                this._count.textContent = text;
            }
        }
        get player() {
            return this._player;
        }
    }
    exports.Quintuples = Quintuples;
    class Player {
        constructor() {
            this.videoControls = document.getElementById('video-controls');
            this.playpause = document.getElementById('playpause');
            this.progress = document.getElementById('progress');
            this.progressBar = document.getElementById('progress-bar');
            this.left = 0;
            this.pressed = false;
            this.speedDrop = new Overlay_1.DropDown("speed dropdown", 1);
            this._animation = {
                play: false,
                frame: 0,
                max: 0,
                speed: 1,
            };
            this.videoControls.classList.toggle('hidden', true);
            this.resize();
        }
        initCallback() {
            this.playpause.addEventListener('click', () => { this.playBtnResponse(); });
            this.progress.addEventListener('mousedown', (event) => { if (event.button == 0) {
                this.pressed = true;
                this.progressResponse(event);
            } });
            document.addEventListener('mousemove', (event) => { this.progressResponse(event); });
            document.addEventListener('mouseup', () => { this.pressed = false; });
        }
        progressResponse(event) {
            if (this.pressed) {
                var pos = (event.clientX - this.left) / this.progress.offsetWidth;
                this.frame = Math.max(Math.min(Math.round(pos * (this._animation.max - 1)), this._animation.max - 1), 0);
            }
        }
        playBtnResponse() {
            // Play/Pause button
            this.play = !this.play;
        }
        // May fall between two frames.
        get position() {
            return this._animation.frame;
        }
        addFrame(num = this.speed) {
            if (this._animation.max == 2000) {
            }
            else {
                num /= 2;
            }
            this.frame = this._animation.frame + num;
        }
        set frame(frame) {
            if (frame < 0) {
                frame = 0;
            }
            else if (frame >= this._animation.max) {
                frame = 0;
            }
            this.progressBar.style.width = String(Math.floor((frame / (this._animation.max - 1)) * 1000) / 10) + '%';
            this._animation.frame = frame;
        }
        get speed() {
            this._animation.speed = this.speedDrop.value;
            return this._animation.speed;
        }
        get play() {
            return this._animation.play;
        }
        set max(max) {
            this._animation.max = max;
        }
        get max() {
            return this._animation.max;
        }
        set play(bool) {
            this._animation.play = bool;
            if (this._animation.play) {
                this.playpause.setAttribute('data-state', 'play');
            }
            else {
                this.playpause.setAttribute('data-state', 'pause');
            }
        }
        Disable(disable) {
            this.videoControls.classList.toggle('hidden', disable);
        }
        resize() {
            this.left = this.progress.getBoundingClientRect().left;
        }
        reset() {
            this.frame = 0;
            this.play = true;
            this._animation.speed = 1;
            this.speedDrop.reset();
            this.resize();
        }
    }
    exports.Player = Player;
    // The compute shader is written for 6 Fourier terms. This rewrites the parts that depend on the number.
    function shaderSource(terms) {
        const sum = (f) => Array.from({ length: terms }, (_, i) => f(i + 1)).join(" + ");
        const evaluate = (name, factor, term) => `fn ${name}(param : f32) -> vec3f {
    let t : f32 = 2 * PI * param;
    return ${factor}*(${sum(term)});
}
`;
        const start = firstCompute_wgsl_1.default.indexOf("fn knotc(");
        return firstCompute_wgsl_1.default.slice(0, start).replace(/array<vec3f, 6>/g, `array<vec3f, ${terms}>`)
            + evaluate("knotc", "1.0", (n) => `knot_info.cos[${n - 1}]*cos(${n}*t) + knot_info.sin[${n - 1}]*sin(${n}*t)`)
            + evaluate("knotd", "2*PI", (n) => `${n}*(knot_info.sin[${n - 1}]*cos(${n}*t) - knot_info.cos[${n - 1}]*sin(${n}*t))`)
            + evaluate("knotd2", "-4*PI*PI", (n) => `${n * n}*(knot_info.cos[${n - 1}]*cos(${n}*t) + knot_info.sin[${n - 1}]*sin(${n}*t))`);
    }
    class WebGPUCalc {
        constructor() {
            this._bufferSize = 0;
            this._calc = {
                error_field: 0.0000001,
                ACPolyAve: 0,
                WrongPoly: [],
            };
            this._cosCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._sinCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._dcosCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._dsinCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._d2cosCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._d2sinCoef = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
            this._calculated = false;
        }
        // Whether circles can be computed in this browser.
        get ready() {
            return this._device !== undefined;
        }
        Initialize() {
            return __awaiter(this, void 0, void 0, function* () {
                // Checks if WebGPU runs
                if (!navigator.gpu) {
                    throw new Error('WebGPU not supported.');
                }
                this._adapter = (yield navigator.gpu.requestAdapter({ powerPreference: "high-performance" }));
                if (!this._adapter) {
                    throw new Error('Couldn\'t request WebGPU adapter.');
                }
                this._device = (yield this._adapter.requestDevice());
                if (!this._device) {
                    throw new Error('Couldn\'t request WebGPU device.');
                }
            });
        }
        initKnot(coefs) {
            this._cosCoef = coefs[0];
            this._sinCoef = coefs[1];
            this._dcosCoef = coefs[2];
            this._dsinCoef = coefs[3];
            this._d2cosCoef = coefs[4];
            this._d2sinCoef = coefs[5];
        }
        KI() {
            var ret = [];
            for (let i = 0; i < this._cosCoef.length; i++) {
                ret.push(this._cosCoef[i][0], this._cosCoef[i][1], this._cosCoef[i][2], 0);
            }
            for (let i = 0; i < this._cosCoef.length; i++) {
                ret.push(this._sinCoef[i][0], this._sinCoef[i][1], this._sinCoef[i][2], 0);
            }
            return new Float32Array(ret);
        }
        get calculated() {
            return this._calculated;
        }
        get wrongPoly() {
            return this._calc.WrongPoly;
        }
        set calculated(bool) {
            this._calculated = bool;
        }
        findCircles(quintuples, doubleCheck, maxCircles, knotDivision, loader) {
            return __awaiter(this, void 0, void 0, function* () {
                // Main function used to calculate the circles.
                // GPU only calculates circles on half the red points. The other half are interpolated
                // from the circles the GPU finds.
                loader.text = (0).toFixed(1) + " %";
                // timeout necessary or the loader text gets stuck.
                yield Overlay_1.Loader.timeout(10);
                this._bufferSize = 5985 * 5 * knotDivision / 2 / GPUloop;
                const KI = this.KI();
                var temp_data = new Array(knotDivision);
                this._bindGroupLayout = this._device.createBindGroupLayout({
                    entries: [
                        {
                            binding: 0,
                            visibility: GPUShaderStage.COMPUTE,
                            buffer: {
                                type: "uniform"
                            }
                        },
                        {
                            binding: 1,
                            visibility: GPUShaderStage.COMPUTE,
                            buffer: {
                                type: "read-only-storage"
                            }
                        },
                        {
                            binding: 2,
                            visibility: GPUShaderStage.COMPUTE,
                            buffer: {
                                type: "storage"
                            }
                        }
                    ]
                });
                const shaderModule = this._device.createShaderModule({
                    code: shaderSource(this._cosCoef.length)
                });
                this._computePipeline = this._device.createComputePipeline({
                    layout: this._device.createPipelineLayout({
                        bindGroupLayouts: [this._bindGroupLayout]
                    }),
                    compute: {
                        module: shaderModule,
                        entryPoint: 'main',
                        constants: {
                            BUFFER_SIZE: this._bufferSize,
                        },
                    },
                });
                for (let i = 0; i < knotDivision; i++) {
                    temp_data[i] = [];
                }
                // This loop is because the data points are too large to put in one buffer.
                for (let calc_iter = 0; calc_iter < GPUloop; calc_iter++) {
                    const [, tlist] = this.sett_i(knotDivision / 2, knotDivision / 2 / GPUloop, knotDivision / 2 / GPUloop * calc_iter);
                    const commandEncoder = this._device.createCommandEncoder();
                    const passEncoder = commandEncoder.beginComputePass();
                    let ki = this._device.createBuffer({
                        size: KI.length * Float32Array.BYTES_PER_ELEMENT,
                        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
                    });
                    this._device.queue.writeBuffer(ki, 0, KI);
                    let input = this._device.createBuffer({
                        size: this._bufferSize * Float32Array.BYTES_PER_ELEMENT,
                        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
                    });
                    let output = this._device.createBuffer({
                        size: this._bufferSize * Float32Array.BYTES_PER_ELEMENT,
                        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC
                    });
                    let staging = this._device.createBuffer({
                        size: this._bufferSize * Float32Array.BYTES_PER_ELEMENT,
                        usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
                    });
                    this._device.queue.writeBuffer(input, 0, tlist);
                    const bindGroup = this._device.createBindGroup({
                        layout: this._bindGroupLayout,
                        entries: [
                            {
                                binding: 0,
                                resource: {
                                    buffer: ki,
                                }
                            },
                            {
                                binding: 1,
                                resource: {
                                    buffer: input,
                                }
                            },
                            {
                                binding: 2,
                                resource: {
                                    buffer: output,
                                }
                            }
                        ]
                    });
                    passEncoder.setPipeline(this._computePipeline);
                    passEncoder.setBindGroup(0, bindGroup);
                    passEncoder.dispatchWorkgroups(200, 200);
                    // End the render pass
                    passEncoder.end();
                    // Copy output buffer to staging buffer
                    commandEncoder.copyBufferToBuffer(output, 0, // Source offset
                    staging, 0, // Destination offset
                    this._bufferSize * Float32Array.BYTES_PER_ELEMENT);
                    // 8: End frame by passing array of command buffers to command queue for execution
                    this._device.queue.submit([commandEncoder.finish()]);
                    // map staging buffer to read results back to JS
                    yield staging.mapAsync(GPUMapMode.READ, 0, // Offset
                    this._bufferSize * Float32Array.BYTES_PER_ELEMENT // Length
                    );
                    var data = new Float32Array(staging.getMappedRange(0, this._bufferSize * Float32Array.BYTES_PER_ELEMENT).slice(0));
                    for (let i = 0; i < data.length / 5; i++) {
                        if ((data[5 * i] == 1.0)) {
                            continue;
                        }
                        var ind = Math.round(data[5 * i] * knotDivision);
                        if ((ind >= knotDivision) || (ind < 0)) {
                            continue;
                        }
                        temp_data[ind].push([data[5 * i], data[5 * i + 1], data[5 * i + 2], data[5 * i + 3], data[5 * i + 4]]);
                    }
                    loader.text = (calc_iter * 100 / GPUloop).toFixed(1) + " %";
                    yield Overlay_1.Loader.timeout(10);
                    if (loader.cancel) {
                        return;
                    }
                }
                var ACPolyOpt = new Array(2);
                ACPolyOpt[0] = [];
                ACPolyOpt[1] = [];
                for (let i = 0; i < knotDivision; i += 2) {
                    temp_data[i] = this.removeDupe(temp_data[i], 0.01);
                    temp_data[i] = temp_data[i].slice(0, maxCircles * 2);
                    temp_data[i] = this.c5_ptolemy(temp_data[i]);
                    temp_data[i] = this.removeDupe(temp_data[i], 0.002);
                    temp_data[i] = temp_data[i].slice(0, maxCircles);
                    this._calc.ACPolyAve += temp_data[i].length % 2;
                    // list of indices with even or odd number of circles, used to double check down below
                    ACPolyOpt[temp_data[i].length % 2].push(i);
                    if (loader.cancel) {
                        return;
                    }
                }
                var frameIndex;
                var leftIndex;
                var rightIndex;
                var maxIndex;
                var tempDoubleCheckData;
                // The circles of half the red points are interpolated from the circles of the other half,
                // which was calculated using GPU.
                for (let i = 1; i < knotDivision; i += 2) {
                    leftIndex = i - 1;
                    rightIndex = i + 1;
                    if (rightIndex == knotDivision) {
                        rightIndex = 0;
                    }
                    tempDoubleCheckData = [];
                    if (temp_data[leftIndex].length < temp_data[rightIndex].length) {
                        maxIndex = rightIndex;
                    }
                    else {
                        maxIndex = leftIndex;
                    }
                    let temp;
                    for (let j = 0; j < temp_data[maxIndex].length; j++) {
                        temp = temp_data[maxIndex][j];
                        tempDoubleCheckData.push([i / knotDivision, temp[1], temp[2], temp[3], temp[4]]);
                    }
                    tempDoubleCheckData = this.c5_ptolemy(tempDoubleCheckData);
                    temp_data[i] = this.removeDupe(tempDoubleCheckData, 0.002);
                    temp_data[i] = temp_data[i].slice(0, maxCircles);
                    ACPolyOpt[temp_data[i].length % 2].push(i);
                    if (loader.cancel) {
                        return;
                    }
                }
                this._calc.ACPolyAve = Math.round(this._calc.ACPolyAve / knotDivision * 2);
                ACPolyOpt[(this._calc.ACPolyAve + 1) % 2] = ACPolyOpt[(this._calc.ACPolyAve + 1) % 2].sort(function (a, b) { return a - b; });
                this._calc.WrongPoly = ACPolyOpt[(this._calc.ACPolyAve + 1) % 2];
                if (doubleCheck) {
                    // Double checks whether there are correct number of circles for each red dot.
                    loader.text = "verifying number of circles";
                    yield Overlay_1.Loader.timeout(10);
                    const wrongACPoly = ACPolyOpt[(this._calc.ACPolyAve + 1) % 2];
                    this._calc.WrongPoly = [];
                    for (let i = 0; i < wrongACPoly.length; i++) {
                        tempDoubleCheckData = [];
                        frameIndex = wrongACPoly[i];
                        leftIndex = mod(frameIndex - 1, knotDivision);
                        rightIndex = mod(frameIndex + 1, knotDivision);
                        maxIndex = leftIndex;
                        let doubiter = 0;
                        // Finds the index with the most and correct number of circles, which is within 10 steps away from current point
                        do {
                            if (temp_data[leftIndex].length < temp_data[rightIndex].length) {
                                maxIndex = rightIndex;
                                rightIndex = mod(rightIndex + 1, knotDivision);
                            }
                            else {
                                maxIndex = leftIndex;
                                rightIndex = mod(rightIndex - 1, knotDivision);
                            }
                            doubiter++;
                        } while ((doubiter < 10) && (temp_data[maxIndex].length % 2 != this._calc.ACPolyAve));
                        let temp;
                        for (let j = 0; j < temp_data[maxIndex].length; j++) {
                            temp = temp_data[maxIndex][j];
                            tempDoubleCheckData.push([frameIndex / knotDivision, temp[1], temp[2], temp[3], temp[4]]);
                        }
                        tempDoubleCheckData = this.c5_ptolemy(tempDoubleCheckData);
                        temp_data[frameIndex] = this.removeDupe(tempDoubleCheckData, 0.002);
                        // Double double check number of circles.
                        if (temp_data[frameIndex].length % 2 != this._calc.ACPolyAve) {
                            doubiter = 0;
                            while ((doubiter < 10) && (temp_data[leftIndex].length % 2 != this._calc.ACPolyAve)) {
                                doubiter++;
                                leftIndex = mod(leftIndex - 1, knotDivision);
                            }
                            maxIndex = leftIndex;
                            tempDoubleCheckData = [];
                            for (let j = 0; j < temp_data[maxIndex].length; j++) {
                                temp = temp_data[maxIndex][j];
                                tempDoubleCheckData.push([frameIndex / knotDivision, temp[1], temp[2], temp[3], temp[4]]);
                            }
                            tempDoubleCheckData = this.c5_ptolemy(tempDoubleCheckData);
                            temp_data[frameIndex] = this.removeDupe(tempDoubleCheckData, 0.002);
                        }
                        if (temp_data[frameIndex].length % 2 != this._calc.ACPolyAve) {
                            this._calc.WrongPoly.push(frameIndex);
                        }
                        if (loader.cancel) {
                            return;
                        }
                    }
                }
                if (doubleCheck) {
                    loader.text = "checking signs of circles";
                    yield Overlay_1.Loader.timeout(10);
                    yield this.repair(temp_data, maxCircles, loader);
                    if (loader.cancel) {
                        return;
                    }
                }
                loader.text = "creating buffers";
                yield Overlay_1.Loader.timeout(10);
                this._calculated = false;
                this.exportFrame(quintuples, temp_data, knotDivision, loader);
                if (loader.cancel) {
                    return;
                }
                quintuples.player.max = knotDivision;
                this._calculated = true;
                quintuples.player.play = true;
            });
        }
        signedCount(circles) {
            return circles.reduce((sum, c) => sum + (0, Sign_2.circleSign)((t) => this.knot(t), c[0], c.slice(1, 5)), 0);
        }
        // The signed count of circles has to be the type-2 invariant of the knot in every frame. Where it
        // is not, circles are missing, so this follows the circles of nearby frames into that frame.
        repair(data, maxCircles, loader) {
            return __awaiter(this, void 0, void 0, function* () {
                const n = data.length;
                const wanted = (0, KnotType_2.typeTwoInvariant)((0, KnotType_2.bestSide)(Array.from({ length: 600 }, (_, i) => this.knot(i / 600))));
                if (wanted === null) {
                    return;
                }
                const error = data.map((circles) => Math.abs(this.signedCount(circles) - wanted));
                for (let sweep = 0; sweep < 4; sweep++) {
                    const step = sweep % 2 === 0 ? 1 : -1;
                    for (let k = 0; k < n; k++) {
                        const i = step > 0 ? k : n - 1 - k;
                        if (error[i] === 0) {
                            continue;
                        }
                        if (k % 50 === 0) {
                            yield Overlay_1.Loader.timeout(0);
                            if (loader.cancel) {
                                return;
                            }
                        }
                        // Newton's method on the circle equations tells apart circles that are very close together.
                        const curve = (t) => this.knot(t);
                        const found = data[i].map((c) => (0, Sign_2.followCircle)(curve, c[0], c.slice(1, 5), 0));
                        for (const offset of [-1, 1, -2, 2]) {
                            const near = data[mod(i + offset, n)];
                            if (error[mod(i + offset, n)] < error[i]) {
                                found.push(...near.map((c) => (0, Sign_2.followCircle)(curve, c[0], c.slice(1, 5), -offset / n)));
                            }
                        }
                        const circles = this.removeDupe(found.filter((t) => t !== null).map((t) => {
                            const points = [i / n].concat(t);
                            const [center, normal, radius] = this.toCVR(curve(points[0]), curve(points[1]), curve(points[2]));
                            return points.concat(center, normal, radius);
                        }), 0.00001).slice(0, maxCircles);
                        const now = Math.abs(this.signedCount(circles) - wanted);
                        if (now < error[i]) {
                            data[i] = circles;
                            error[i] = now;
                        }
                    }
                }
                this._calc.WrongPoly = error.map((_, i) => i).filter((i) => error[i] !== 0);
            });
        }
        removeDupe(list, aprox) {
            let temp = [];
            for (var i = 0; i < list.length; i++) {
                var include = true;
                let len2 = temp.length;
                for (var j = 0; j < len2; j++) {
                    // Positions 0 and 1 are the same point of the knot.
                    const diff = Math.hypot(...[1, 2, 3, 4].map((k) => {
                        const d = list[i][k] - temp[j][k];
                        return d - Math.round(d);
                    }));
                    if (diff < aprox) {
                        include = false;
                    }
                }
                if (include) {
                    temp.push(list[i]);
                }
            }
            return temp;
        }
        sett_i(knotDivision, t_0num, offset) {
            var ind2, ind3, ind4, ind5;
            var ind1;
            var length = 0;
            const partitions = 22;
            const t_i = new Float32Array(5985 * t_0num * 5);
            length = 0;
            for (ind1 = 0; ind1 < t_0num; ind1++) {
                for (ind2 = 1; ind2 < partitions; ind2++) {
                    for (ind3 = ind2 + 1; ind3 < partitions; ind3++) {
                        for (ind4 = ind3 + 1; ind4 < partitions; ind4++) {
                            for (ind5 = ind4 + 1; ind5 < partitions; ind5++) {
                                t_i[length] = offset / knotDivision + ind1 / knotDivision;
                                t_i[length + 1] = ind2 / partitions + t_i[length];
                                t_i[length + 2] = ind3 / partitions + t_i[length];
                                t_i[length + 3] = ind4 / partitions + t_i[length];
                                t_i[length + 4] = ind5 / partitions + t_i[length];
                                length += 5;
                            }
                        }
                    }
                }
            }
            return [length, t_i];
        }
        exportFrame(quintuples, data, knotDivision, loader) {
            // sets the frame of quintuples.
            var c;
            var n;
            var r;
            var frame = Array(knotDivision);
            var tempSphere;
            var radID;
            for (let iter = 0; iter < knotDivision; iter++) {
                frame[iter] = {
                    redPoints: {
                        position: this.knot(iter / knotDivision)
                    },
                    blackPoints: [],
                    circles: [],
                };
                tempSphere = [];
                var frameData = data[iter];
                for (let i = 0; i < frameData.length; i++) {
                    var include = [true, true, true, true];
                    c = [frameData[i][5], frameData[i][6], frameData[i][7]];
                    n = [frameData[i][8], frameData[i][9], frameData[i][10]];
                    r = frameData[i][11];
                    radID = (0, Tween_1.radiusID)(r);
                    frame[iter].circles.push({
                        center: c, normal: n, radius: r, radID: radID,
                        sign: (0, Sign_2.circleSign)((t) => this.knot(t), frameData[i][0], frameData[i].slice(1, 5)),
                    });
                    const points = [1, 2, 3, 4].map((k) => this.knot(frameData[i][k]));
                    for (let j = 0; j < tempSphere.length; j++) {
                        for (let k = 0; k < 4; k++) {
                            if (gl_matrix_11.vec3.dist(tempSphere[j].position, points[k]) < 0.001) {
                                include[k] = false;
                            }
                        }
                    }
                    for (let k = 0; k < 4; k++) {
                        if (include[k]) {
                            tempSphere.push({ position: points[k] });
                        }
                    }
                }
                frame[iter].blackPoints = tempSphere;
                if (loader.cancel) {
                    return;
                }
            }
            const coefs = [this._cosCoef, this._sinCoef];
            quintuples.setFrames(frame, (param) => WebGPUCalc.series(coefs[0], coefs[1], param, 1));
        }
        toCVR(v1, v2, v3) {
            const v12 = subtract(v1, v2);
            const v23 = subtract(v2, v3);
            const v31 = subtract(v3, v1);
            // A perp vect...
            var v = crossprod(v12, v23);
            // The radius...
            const r = .5 * (lenv(v12) * lenv(v23) * lenv(v31)) / lenv(v);
            // The center...
            const alpha = -0.5 * ((lenv(v23) * lenv(v23)) * dot(v12, v31)) / dot(v, v);
            const beta = -0.5 * ((lenv(v31) * lenv(v31)) * dot(v12, v23)) / dot(v, v);
            const gamma = -0.5 * ((lenv(v12) * lenv(v12)) * dot(v31, v23)) / dot(v, v);
            const c = addv(addv(scalarmult(alpha, v1), scalarmult(beta, v2)), scalarmult(gamma, v3));
            // Normalize v now
            v = normalize(v);
            return [c, v, r];
        }
        decim(t_i) {
            for (var i = 1; i < 5; i++) {
                t_i[i] %= 1;
                if (t_i[i] < 0) {
                    t_i[i] += 1;
                }
            }
        }
        proxim(t_i, proxim_double) {
            for (var i = 0; i < 5; i++) {
                for (var j = i + 1; j < 5; j++) {
                    if ((Math.abs(t_i[i] - t_i[j]) < proxim_double) ||
                        (Math.abs(t_i[i] - t_i[j] + 1) < proxim_double) ||
                        (Math.abs(t_i[j] - t_i[i] + 1) < proxim_double)) {
                        return true;
                    }
                }
            }
            return false;
        }
        modified_Cholesky(A, X) {
            // Solves the system of equations using modified Cholesky decomposition as presented in 
            //"Gill, P. E., Murray, W., and Wright, M. H. (1981). Practical optimization. Academic Press."
            if ((A.length != 16) || (X.length != 4)) {
                throw new Error("dimension error in modified_Cholesky");
            }
            var max_diag = 0.0;
            var max_nondiag = 0.0;
            var i, j, k, s;
            for (i = 0; i < 4; i++) {
                if (Math.abs(A[i * 4 + i]) > max_diag) {
                    max_diag = Math.abs(A[i * 4 + i]);
                }
                for (j = 0; j < 4; j++) {
                    if ((Math.abs(A[i * 4 + j]) > max_nondiag) && (j != i)) {
                        max_nondiag = Math.abs(A[i * 4 + j]);
                    }
                }
            }
            var beta2 = Math.max(max_diag, max_nondiag / (Math.sqrt(4 * 4 - 1)), 0.0001);
            var temp = new Array(16);
            var D = new Array(4);
            var L = new Array(16);
            var theta = [0, 0, 0, 0];
            for (j = 0; j < 4; j++) {
                temp[j * 4 + j] = A[j * 4 + j];
                for (s = 0; s < j; s++) {
                    temp[j * 4 + j] -= D[s] * L[j * 4 + s] * L[j * 4 + s];
                }
                for (i = j + 1; i < 4; i++) {
                    temp[i * 4 + j] = A[i * 4 + j];
                    for (s = 0; s < j; s++) {
                        temp[i * 4 + j] -= D[s] * L[i * 4 + s] * L[j * 4 + s];
                    }
                    if (theta[j] < Math.abs(temp[i * 4 + j])) {
                        theta[j] = Math.abs(temp[i * 4 + j]);
                    }
                }
                D[j] = Math.max(Math.abs(temp[j * 4 + j]), theta[j] * theta[j] / beta2, 0.001);
                for (i = j + 1; i < 4; i++) {
                    L[i * 4 + j] = temp[i * 4 + j] / D[j];
                }
                L[j * 4 + j] = 1.0;
            }
            // forward substitution.
            var y = new Array(4);
            var sum;
            for (i = 0; i < 4; i++) {
                sum = X[i];
                for (j = 0; j < i; j++) {
                    sum -= L[i * 4 + j] * y[j];
                }
                y[i] = sum / L[i * 4 + i];
            }
            // back substitution.
            var retval = [0, 0, 0, 0];
            for (k = 4 - 1; k >= 0; k--) {
                sum = y[k];
                for (j = k + 1; j < 4; j++) {
                    sum -= L[j * 4 + k] * retval[j] * D[k];
                }
                retval[k] = sum / (D[k]);
            }
            return retval;
        }
        gradient_ptolemy(nv, vdv, grad) {
            const dptolemy1423d2 = (-nv[2] / nv[4]) * vdv[1] + (-nv[1] / nv[5]) * vdv[2] - (nv[7] / nv[0]) * vdv[0];
            const dptolemy1423d3 = (nv[2] / nv[4]) * vdv[5] + (nv[5] / nv[1]) * vdv[4] - (-nv[0] / nv[7]) * vdv[6];
            const dptolemy1423d4 = (nv[4] / nv[2]) * vdv[8] + (nv[1] / nv[5]) * vdv[9] - (nv[0] / nv[7]) * vdv[10];
            const dptolemy1253d2 = (nv[8] / nv[0]) * vdv[0] + (-nv[1] / nv[6]) * vdv[3] - (-nv[3] / nv[4]) * vdv[1];
            const dptolemy1253d3 = (-nv[0] / nv[8]) * vdv[7] + (nv[6] / nv[1]) * vdv[4] - (nv[3] / nv[4]) * vdv[5];
            const dptolemy1253d5 = (nv[0] / nv[8]) * vdv[13] + (nv[1] / nv[6]) * vdv[12] - (nv[4] / nv[3]) * vdv[11];
            grad[0] = dptolemy1423d2 + dptolemy1253d2;
            grad[1] = dptolemy1423d3 + dptolemy1253d3;
            grad[2] = dptolemy1423d4;
            grad[3] = dptolemy1253d5;
        }
        hessian_ptolemy(nv, vdv, dvdv, vd2v, hess) {
            const d2ptolemy1423d2d2 = ((-nv[2] / nv[4]) * (vd2v[1] - dvdv[0] + (Math.pow(vdv[1], 2) / Math.pow(nv[4], 2)))
                + (-nv[1] / nv[5]) * (vd2v[2] - dvdv[0] + (Math.pow(vdv[2], 2) / Math.pow(nv[5], 2)))
                - (nv[7] / nv[0]) * (vd2v[0] + dvdv[0] - (Math.pow(vdv[0], 2) / Math.pow(nv[0], 2))));
            const d2ptolemy1423d2d3 = (1 / (nv[7] * nv[0]) * vdv[6] * vdv[0]
                + (-nv[2] / nv[4]) * (dvdv[1] - (vdv[5] * vdv[1] / Math.pow(nv[4], 2))) + 1 / (-nv[1] * nv[5]) * vdv[4] * vdv[2]);
            const d2ptolemy1423d2d4 = (-1 / (nv[7] * nv[0]) * vdv[10] * vdv[0] + 1 / (-nv[2] * nv[4]) * vdv[8] * vdv[1]
                + (-nv[1] / nv[5]) * (dvdv[2] - (vdv[9] * vdv[2] / Math.pow(nv[5], 2))));
            const d2ptolemy1423d3d3 = ((nv[2] / nv[4]) * (vd2v[5] + dvdv[4] - (Math.pow(vdv[5], 2) / Math.pow(nv[4], 2)))
                + (nv[5] / nv[1]) * (vd2v[4] + dvdv[4] - (Math.pow(vdv[4], 2) / Math.pow(nv[1], 2)))
                - (-nv[0] / nv[7]) * (vd2v[6] - dvdv[4] + (Math.pow(vdv[6], 2) / Math.pow(nv[7], 2))));
            const d2ptolemy1423d3d4 = (-(-nv[0] / nv[7]) * (dvdv[5] - vdv[10] * vdv[6] / Math.pow(nv[7], 2))
                + 1 / (nv[2] * nv[4]) * vdv[8] * vdv[5] + 1 / (nv[5] * nv[1]) * vdv[9] * vdv[4]);
            const d2ptolemy1423d4d4 = ((nv[4] / nv[2]) * (vd2v[8] + dvdv[7] - (Math.pow(vdv[8], 2) / Math.pow(nv[2], 2)))
                + (nv[1] / nv[5]) * (vd2v[9] + dvdv[7] - (Math.pow(vdv[9], 2) / Math.pow(nv[5], 2)))
                - (nv[0] / nv[7]) * (vd2v[10] + dvdv[7] - (Math.pow(vdv[10], 2) / Math.pow(nv[7], 2))));
            const d2ptolemy1253d2d2 = ((nv[8] / nv[0]) * (vd2v[0] + dvdv[0] - (Math.pow(vdv[0], 2) / Math.pow(nv[0], 2)))
                + (-nv[1] / nv[6]) * (vd2v[3] - dvdv[0] + (Math.pow(vdv[3], 2) / Math.pow(nv[6], 2)))
                - (-nv[3] / nv[4]) * (vd2v[1] - dvdv[0] + (Math.pow(vdv[1], 2) / Math.pow(nv[4], 2))));
            const d2ptolemy1253d2d3 = (-(-nv[3] / nv[4]) * (dvdv[1] - vdv[1] * vdv[5] / Math.pow(nv[4], 2))
                + 1 / (-nv[8] * nv[0]) * vdv[7] * vdv[0] + 1 / (-nv[1] * nv[6]) * vdv[4] * vdv[3]);
            const d2ptolemy1253d2d5 = (-1 / (-nv[3] * nv[4]) * vdv[11] * vdv[1] + 1 / (nv[8] * nv[0]) * vdv[13] * vdv[0]
                + (-nv[1] / nv[6]) * (dvdv[3] - vdv[3] * vdv[12] / Math.pow(nv[6], 2)));
            const d2ptolemy1253d3d3 = ((-nv[0] / nv[8]) * (vd2v[7] - dvdv[4] + (Math.pow(vdv[7], 2) / Math.pow(nv[8], 2)))
                + (nv[6] / nv[1]) * (vd2v[4] + dvdv[4] - (Math.pow(vdv[4], 2) / Math.pow(nv[1], 2)))
                - (nv[3] / nv[4]) * (vd2v[5] + dvdv[4] - (Math.pow(vdv[5], 2) / Math.pow(nv[4], 2))));
            const d2ptolemy1253d3d5 = (-1 / (nv[3] * nv[4]) * vdv[11] * vdv[5] + (-nv[0] / nv[8]) * (dvdv[6] - vdv[7] * vdv[13] / Math.pow(nv[8], 2))
                + 1 / (nv[6] * nv[1]) * vdv[12] * vdv[4]);
            const d2ptolemy1253d5d5 = ((nv[0] / nv[8]) * (vd2v[13] + dvdv[8] - (Math.pow(vdv[13], 2) / Math.pow(nv[8], 2)))
                + (nv[1] / nv[6]) * (vd2v[12] + dvdv[8] - (Math.pow(vdv[12], 2) / Math.pow(nv[6], 2)))
                - (nv[4] / nv[3]) * (vd2v[11] + dvdv[8] - (Math.pow(vdv[11], 2) / Math.pow(nv[3], 2))));
            hess[0] = d2ptolemy1423d2d2 + d2ptolemy1253d2d2;
            hess[1] = d2ptolemy1423d2d3 + d2ptolemy1253d2d3;
            hess[2] = d2ptolemy1423d2d4;
            hess[3] = d2ptolemy1253d2d5;
            hess[4] = d2ptolemy1423d2d3 + d2ptolemy1253d2d3;
            hess[5] = d2ptolemy1423d3d3 + d2ptolemy1253d3d3;
            hess[6] = d2ptolemy1423d3d4;
            hess[7] = d2ptolemy1253d3d5;
            hess[8] = d2ptolemy1423d2d4;
            hess[9] = d2ptolemy1423d3d4;
            hess[10] = d2ptolemy1423d4d4;
            hess[11] = 0.0;
            hess[12] = d2ptolemy1253d2d5;
            hess[13] = d2ptolemy1253d3d5;
            hess[14] = 0.0;
            hess[15] = d2ptolemy1253d5d5;
        }
        setvariables(t_i, v, nv, vv, dv, vdv, dvdv, d2v, vd2v) {
            v[0] = this.knot(t_i[0]);
            v[1] = this.knot(t_i[1]);
            v[2] = this.knot(t_i[2]);
            v[3] = this.knot(t_i[3]);
            v[4] = this.knot(t_i[4]);
            vv[0] = subtract(v[1], v[0]);
            vv[1] = subtract(v[2], v[0]);
            vv[2] = subtract(v[3], v[0]);
            vv[3] = subtract(v[4], v[0]);
            vv[4] = subtract(v[2], v[1]);
            vv[5] = subtract(v[3], v[1]);
            vv[6] = subtract(v[4], v[1]);
            vv[7] = subtract(v[3], v[2]);
            vv[8] = subtract(v[4], v[2]);
            nv[0] = lenv(vv[0]);
            nv[1] = lenv(vv[1]);
            nv[2] = lenv(vv[2]);
            nv[3] = lenv(vv[3]);
            nv[4] = lenv(vv[4]);
            nv[5] = lenv(vv[5]);
            nv[6] = lenv(vv[6]);
            nv[7] = lenv(vv[7]);
            nv[8] = lenv(vv[8]);
            for (var i = 0; i < 9; i++) {
                if (nv[i] < this._calc.error_field) {
                    return true;
                }
            }
            dv[0] = this.dknot(t_i[1]);
            dv[1] = this.dknot(t_i[2]);
            dv[2] = this.dknot(t_i[3]);
            dv[3] = this.dknot(t_i[4]);
            vdv[0] = dot(vv[0], dv[0]);
            vdv[1] = dot(vv[4], dv[0]);
            vdv[2] = dot(vv[5], dv[0]);
            vdv[3] = dot(vv[6], dv[0]);
            vdv[4] = dot(vv[1], dv[1]);
            vdv[5] = dot(vv[4], dv[1]);
            vdv[6] = dot(vv[7], dv[1]);
            vdv[7] = dot(vv[8], dv[1]);
            vdv[8] = dot(vv[2], dv[2]);
            vdv[9] = dot(vv[5], dv[2]);
            vdv[10] = dot(vv[7], dv[2]);
            vdv[11] = dot(vv[3], dv[3]);
            vdv[12] = dot(vv[6], dv[3]);
            vdv[13] = dot(vv[8], dv[3]);
            d2v[0] = this.d2knot(t_i[1]);
            d2v[1] = this.d2knot(t_i[2]);
            d2v[2] = this.d2knot(t_i[3]);
            d2v[3] = this.d2knot(t_i[4]);
            vd2v[0] = dot(vv[0], d2v[0]);
            vd2v[1] = dot(vv[4], d2v[0]);
            vd2v[2] = dot(vv[5], d2v[0]);
            vd2v[3] = dot(vv[6], d2v[0]);
            vd2v[4] = dot(vv[1], d2v[1]);
            vd2v[5] = dot(vv[4], d2v[1]);
            vd2v[6] = dot(vv[7], d2v[1]);
            vd2v[7] = dot(vv[8], d2v[1]);
            vd2v[8] = dot(vv[2], d2v[2]);
            vd2v[9] = dot(vv[5], d2v[2]);
            vd2v[10] = dot(vv[7], d2v[2]);
            vd2v[11] = dot(vv[3], d2v[3]);
            vd2v[12] = dot(vv[6], d2v[3]);
            vd2v[13] = dot(vv[8], d2v[3]);
            dvdv[0] = dot(dv[0], dv[0]);
            dvdv[1] = dot(dv[0], dv[1]);
            dvdv[2] = dot(dv[0], dv[2]);
            dvdv[3] = dot(dv[0], dv[3]);
            dvdv[4] = dot(dv[1], dv[1]);
            dvdv[5] = dot(dv[1], dv[2]);
            dvdv[6] = dot(dv[1], dv[3]);
            dvdv[7] = dot(dv[2], dv[2]);
            dvdv[8] = dot(dv[3], dv[3]);
            return false;
        }
        static series(cosCoef, sinCoef, param, scale) {
            const t = param * 2 * pi;
            const p = [0, 0, 0];
            for (let n = 0; n < cosCoef.length; n++) {
                const c = scale * cos((n + 1) * t);
                const s = scale * sin((n + 1) * t);
                for (let k = 0; k < 3; k++) {
                    p[k] += cosCoef[n][k] * c + sinCoef[n][k] * s;
                }
            }
            return p;
        }
        knot(param) {
            return WebGPUCalc.series(this._cosCoef, this._sinCoef, param, 1);
        }
        dknot(param) {
            return WebGPUCalc.series(this._dcosCoef, this._dsinCoef, param, 2 * pi);
        }
        d2knot(param) {
            return WebGPUCalc.series(this._d2cosCoef, this._d2sinCoef, param, 4 * pi * pi);
        }
        c5_ptolemy(list) {
            // Input: array of array of numbers. The first five numbers in the inner array
            // represent five points on the knot to start the newton's method on.
            // 
            // Output: array of array of numbers. The inner array represents each circle found, 
            // and it includes the radius, position normal vec of the circle and the point of intersection with the knot.
            // 
            // Finds circles using Newton's method on gradient of ptolemy inequality.
            // 
            var quint = [];
            const max_iter = 250;
            var v = new Array(5);
            var vv = new Array(9);
            var nv = new Array(9);
            var dv = new Array(4);
            var vdv = new Array(14);
            var dvdv = new Array(9);
            var d2v = new Array(4);
            var vd2v = new Array(14);
            var t_i = [0, 0, 0, 0, 0];
            var grad = [0, 0, 0, 0];
            var grad_length;
            var diff = [0, 0, 0, 0];
            var ptol;
            var hess = [0, 0, 0, 0,
                0, 0, 0, 0,
                0, 0, 0, 0,
                0, 0, 0, 0];
            const stop_double = 0.00001;
            var bad_abort = false;
            var i;
            var iter = 0;
            const c = 0.0001;
            const rho = 0.75;
            var alpha;
            var diff_len;
            var grad_dot_diff;
            var counter;
            var x_n = [0, 0, 0, 0, 0];
            var func;
            for (let ticker = 0; ticker < list.length; ticker++) {
                t_i[0] = list[ticker][0];
                t_i[1] = list[ticker][1];
                t_i[2] = list[ticker][2];
                t_i[3] = list[ticker][3];
                t_i[4] = list[ticker][4];
                iter = 0;
                while (iter < max_iter) {
                    bad_abort = this.setvariables(t_i, v, nv, vv, dv, vdv, dvdv, d2v, vd2v);
                    if (bad_abort) {
                        break;
                    }
                    ptol = nv[0] * nv[8] + nv[1] * nv[6] - nv[3] * nv[4] + nv[2] * nv[4] + nv[5] * nv[1] - nv[0] * nv[7];
                    this.gradient_ptolemy(nv, vdv, grad);
                    this.hessian_ptolemy(nv, vdv, dvdv, vd2v, hess);
                    grad_length = Math.sqrt(Math.pow(grad[0], 2)
                        + Math.pow(grad[1], 2)
                        + Math.pow(grad[2], 2)
                        + Math.pow(grad[3], 2));
                    if ((grad_length < 0.0000001) || (ptol <= 0.0000001)) {
                        if (ptol > 0.0000001) {
                            break;
                        }
                        var [center, normal, radius] = this.toCVR(this.knot(t_i[0]), this.knot(t_i[1]), this.knot(t_i[2]));
                        quint.push([t_i, center, normal, radius].flat());
                        break;
                    }
                    diff = this.modified_Cholesky(hess, grad);
                    counter = 0;
                    alpha = 1.0 / rho;
                    diff_len = Math.sqrt(Math.pow(diff[0], 2)
                        + Math.pow(diff[1], 2)
                        + Math.pow(diff[2], 2)
                        + Math.pow(diff[3], 2));
                    grad_dot_diff = (grad[0] * diff[0]
                        + grad[1] * diff[1]
                        + grad[2] * diff[2]
                        + grad[3] * diff[3]);
                    // Backtracking line search
                    do {
                        alpha *= rho;
                        counter++;
                        x_n[0] = t_i[0];
                        for (i = 0; i < 4; i++) {
                            x_n[i + 1] = t_i[i + 1] - alpha * diff[i];
                        }
                        v[1] = this.knot(x_n[1]);
                        v[2] = this.knot(x_n[2]);
                        v[3] = this.knot(x_n[3]);
                        v[4] = this.knot(x_n[4]);
                        vv[0] = subtract(v[1], v[0]);
                        vv[1] = subtract(v[2], v[0]);
                        vv[2] = subtract(v[3], v[0]);
                        vv[3] = subtract(v[4], v[0]);
                        vv[4] = subtract(v[2], v[1]);
                        vv[5] = subtract(v[3], v[1]);
                        vv[6] = subtract(v[4], v[1]);
                        vv[7] = subtract(v[3], v[2]);
                        vv[8] = subtract(v[4], v[2]);
                        nv[0] = lenv(vv[0]);
                        nv[1] = lenv(vv[1]);
                        nv[2] = lenv(vv[2]);
                        nv[3] = lenv(vv[3]);
                        nv[4] = lenv(vv[4]);
                        nv[5] = lenv(vv[5]);
                        nv[6] = lenv(vv[6]);
                        nv[7] = lenv(vv[7]);
                        nv[8] = lenv(vv[8]);
                        func = nv[0] * nv[8] + nv[1] * nv[6] - nv[3] * nv[4] + nv[2] * nv[4] + nv[5] * nv[1] - nv[0] * nv[7];
                    } while ((func > (ptol - c * alpha * grad_dot_diff)) && (alpha * diff_len > 0.000005) && (counter < 20));
                    t_i = [x_n[0], x_n[1], x_n[2], x_n[3], x_n[4]];
                    this.decim(t_i);
                    if (this.proxim(t_i, 0.0002)) {
                        break;
                    }
                    iter++;
                }
            }
            return quint;
        }
    }
    exports.WebGPUCalc = WebGPUCalc;
    function contains(arr, value) {
        var index = arr.indexOf(value);
        if (index > -1) {
            return true;
        }
        return false;
    }
    function subtract(a, b) {
        return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    }
    function addv(a, b) {
        return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    }
    function lenv(a) {
        return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    }
    function scalarmult(c, a) {
        return [c * a[0], c * a[1], c * a[2]];
    }
    function dot(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }
    function crossprod(a, b) {
        return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    }
    function normalize(a) {
        const lena = lenv(a);
        return [a[0] / lena, a[1] / lena, a[2] / lena];
    }
});
// A lamp a little over the viewer's shoulder. It moves with the camera and casts shadows, also
// on a white wall that stays behind the knot.
define("libs/models/Lamp", ["require", "exports", "gl-matrix", "../../shaders/ShadowVertex.glsl", "../../shaders/ShadowFrag.glsl", "libs/utils/glUtils", "libs/models/Camera"], function (require, exports, gl_matrix_12, ShadowVertex_glsl_1, ShadowFrag_glsl_1, glUtils_4, Camera_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Lamp = void 0;
    ShadowVertex_glsl_1 = __importDefault(ShadowVertex_glsl_1);
    ShadowFrag_glsl_1 = __importDefault(ShadowFrag_glsl_1);
    const Direction = [0.5, 0.6, 1]; // towards the lamp: right, up and back, as the viewer sees it
    const MapSize = 4096;
    const WallDistance = 1.1; // from the origin, in units of the size of the knot
    // Ambient, diffuse and specular light.
    const OnKnot = [0.42, 0.68, 0.5];
    const OnCircles = [0.95, 0.45, 0.25]; // bright even in the shade, unlike a shadow
    const OnWall = [0.72, 0.36, 0];
    class Lamp {
        constructor() {
            this.size = 0;
            this._program = null;
            this._target = null;
            this._map = null;
            this._size = MapSize;
            this._wall = {};
        }
        prepare(gl) {
            if (this._program) {
                return this._program;
            }
            this._size = Math.min(MapSize, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
            this._map = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, this._map);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this._size, this._size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
                gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
            }
            for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
                gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
            }
            const depth = gl.createRenderbuffer();
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
            gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this._size, this._size);
            this._target = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, this._target);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._map, 0);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            return this._program = glUtils_4.glUtils.createProgram(gl, ShadowVertex_glsl_1.default, ShadowFrag_glsl_1.default);
        }
        // Draws the wall with its shadows, and lights the main program with the lamp. `size` is how far the
        // knot reaches from the origin. Everything that casts a shadow is drawn by `casters`.
        light(gl, program, view, size, casters) {
            const toWorld = gl_matrix_12.mat4.invert(gl_matrix_12.mat4.create(), view);
            const eye = gl_matrix_12.vec3.transformMat4(gl_matrix_12.vec3.create(), [0, 0, 0], toWorld);
            const lamp = gl_matrix_12.vec3.transformMat4(gl_matrix_12.vec3.create(), Direction, toWorld);
            const direction = gl_matrix_12.vec3.normalize(gl_matrix_12.vec3.create(), gl_matrix_12.vec3.subtract(gl_matrix_12.vec3.create(), lamp, eye));
            const up = gl_matrix_12.vec3.subtract(gl_matrix_12.vec3.create(), gl_matrix_12.vec3.transformMat4(gl_matrix_12.vec3.create(), [0, 1, 0], toWorld), eye);
            // Coordinates as seen from the lamp, with the third one increasing towards it.
            const from = gl_matrix_12.mat4.lookAt(gl_matrix_12.mat4.create(), [0, 0, 0], gl_matrix_12.vec3.negate(gl_matrix_12.vec3.create(), direction), up);
            gl.useProgram(program);
            const at = (name) => gl.getUniformLocation(program, name);
            gl.uniform1i(at("uLamp"), 1);
            gl.uniform3fv(at("uLampDirection"), direction);
            gl.uniform3fv(at("uEye"), eye);
            gl.uniform1f(at("uLampSize"), this.size);
            // The shadows of large circles fall far from the knot, so the wall has a map of its own, which
            // covers all of the wall that is in the window.
            const wall = gl_matrix_12.vec3.transformMat4(gl_matrix_12.vec3.create(), [0, 0, 0], view)[2] - WallDistance * size;
            const high = Math.abs(wall) * Math.tan(Camera_1.FieldOfView / 2), wide = high * gl.canvas.width / gl.canvas.height;
            const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => {
                const p = gl_matrix_12.vec3.transformMat4(gl_matrix_12.vec3.create(), [x * wide, y * high, wall], toWorld);
                return gl_matrix_12.vec3.transformMat4(p, p, from);
            });
            const [low, top] = [Math.min, Math.max].map((most) => [0, 1, 2].map((k) => most(...corners.map((c) => c[k]))));
            const half = 1.05 * Math.max(top[0] - low[0], top[1] - low[1]) / 2;
            gl.uniform3fv(at("uLampLight"), OnWall);
            this.drawMap(gl, program, from, [(low[0] + top[0]) / 2, (low[1] + top[1]) / 2], half, 4 * size, 1 - low[2], size, casters);
            this.drawWall(gl, program, toWorld, wall);
            // A sharper map for the shadows that the knot and the circles cast on each other.
            const reach = 1.6 * size;
            gl.uniform3fv(at("uLampLight"), OnKnot);
            this.drawMap(gl, program, from, [0, 0], reach, 2 * reach, 2 * reach, size, casters);
        }
        // Draws the shadow map of a square around `center`, as seen from the lamp, and gives it to the main
        // program. It reaches from `front` before the origin to `back` behind it.
        drawMap(gl, program, from, center, half, front, back, size, casters) {
            const shadow = this.prepare(gl);
            const box = gl_matrix_12.mat4.ortho(gl_matrix_12.mat4.create(), center[0] - half, center[0] + half, center[1] - half, center[1] + half, -front, back);
            const shadowView = gl_matrix_12.mat4.multiply(gl_matrix_12.mat4.create(), box, from);
            gl.useProgram(shadow);
            gl.bindTexture(gl.TEXTURE_2D, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, this._target);
            gl.viewport(0, 0, this._size, this._size);
            const clear = gl.getParameter(gl.COLOR_CLEAR_VALUE);
            gl.clearColor(1, 1, 1, 1);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniformMatrix4fv(gl.getUniformLocation(shadow, "uShadowView"), false, shadowView);
            // Arrays that only the main program uses would refer to deleted buffers.
            for (let i = 0; i < gl.getParameter(gl.MAX_VERTEX_ATTRIBS); i++) {
                gl.disableVertexAttribArray(i);
            }
            casters(shadow);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
            gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
            gl.useProgram(program);
            const at = (name) => gl.getUniformLocation(program, name);
            const texel = 2 * half / this._size, deep = front + back;
            gl.uniformMatrix4fv(at("uShadowView"), false, shadowView);
            gl.uniform1f(at("uShadowTexel"), 1 / this._size);
            gl.uniform1f(at("uShadowOffset"), 1.5 * texel);
            gl.uniform1f(at("uShadowBias"), 4 * texel / deep);
            gl.uniform1f(at("uShadowDeep"), deep / (2 * half));
            gl.uniform1f(at("uShadowFront"), (front - size) / deep);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this._map);
            gl.uniform1i(at("uShadowMap"), 0);
        }
        // Fills the window with a wall that faces the viewer, at height z in the viewer's coordinates. It
        // never hides anything, so a circle that is larger than the knot can pass through it.
        drawWall(gl, program, toWorld, z) {
            const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
            const list = (f) => new Float32Array(corners.map(f).reduce((a, b) => a.concat(b), []));
            const attributes = {
                aPosition: { size: 3, offset: 0, bufferData: list((c) => [c[0], c[1], 0]) },
                aNormal: { size: 3, offset: 0, bufferData: list(() => [0, 0, 1]) },
                aColor: { size: 4, offset: 0, bufferData: list(() => [1, 1, 1, 1]) },
            };
            if (!this._wall.aPosition) {
                this._wall = glUtils_4.glUtils.initBuffers(gl, program, attributes)[0];
            }
            glUtils_4.glUtils.bindBuffers(gl, program, attributes, this._wall);
            const wide = 10 * Math.abs(z);
            const world = gl_matrix_12.mat4.translate(gl_matrix_12.mat4.create(), toWorld, [0, 0, z]);
            gl.uniformMatrix3fv(gl.getUniformLocation(program, "uNormalMatrix"), false, gl_matrix_12.mat3.fromMat4(gl_matrix_12.mat3.create(), toWorld));
            gl.uniformMatrix4fv(gl.getUniformLocation(program, "mWorld"), false, gl_matrix_12.mat4.scale(world, world, [wide, wide, 1]));
            gl.depthMask(false);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.depthMask(true);
        }
        // Lights whatever is drawn next so that it does not look like a shadow.
        brighten(gl, program) {
            gl.uniform3fv(gl.getUniformLocation(program, "uLampLight"), OnCircles);
        }
        // Goes back to the ordinary light.
        off(gl, program) {
            gl.uniform1i(gl.getUniformLocation(program, "uLamp"), 0);
        }
    }
    exports.Lamp = Lamp;
});
define("libs/controls/Scene", ["require", "exports", "libs/diagram/DiagramEditor", "libs/diagram/Lift", "libs/knot/FourierKnot", "libs/knot/Coloring", "libs/knot/Quintuples", "libs/controls/Overlay", "libs/models/Lamp"], function (require, exports, DiagramEditor_1, Lift_1, FourierKnot_2, Coloring_1, Quintuples_1, Overlay_2, Lamp_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.KnotMenu = exports.Scene = void 0;
    const HoldTime = 900; // milliseconds to show the diagram before it starts to move
    const Pace = 0.08 / 1000; // how fast corners may move, in knot lengths per millisecond
    const FrameBudget = 12; // milliseconds of computing per drawn frame
    class Scene {
        constructor() {
            var _a;
            this._loader = new Overlay_2.Loader();
            this._loader.initCallback();
            this._editor = new DiagramEditor_1.DiagramEditor(() => { this._knotMenu.diagramChanged(); });
            this._nodeArr = [];
            this._terms = 6;
            this._fourierKnot = new FourierKnot_2.FourierKnot();
            this._relaxation = null;
            this._flowing = false;
            this._flowKnot = new FourierKnot_2.FourierKnot();
            this._energyScale = null;
            this._energyColor = null;
            this._shown = { style: "", data: null };
            this._lamp = new Lamp_1.Lamp();
            this._lastFrame = 0;
            this._hold = 0;
            this.onFlowStart = () => { };
            this.onFlowMove = () => { };
            this._quintpules = new Quintuples_1.Quintuples();
            this._webGPUCalc = new Quintuples_1.WebGPUCalc();
            this._freeze = false;
            this._knotMenu = new KnotMenu(this);
            this._knotMenu.initCallback();
            this._editor.initCallback();
            this._exportData = document.getElementById("export-data");
            (_a = this._exportData) === null || _a === void 0 ? void 0 : _a.addEventListener("click", () => { this.exportData(); });
        }
        get sceneType() {
            return this._knotMenu.sceneType;
        }
        advanceScene(str) {
            return __awaiter(this, void 0, void 0, function* () {
                this._freeze = true;
                this.editor.Disable(true);
                if (str === "Quintuples") {
                    if (!this.fourierKnot.calculated || this.fourierKnot.intersecting) {
                        alert("Tried to find circles on incomplete knot");
                        this._knotMenu.sceneType = "Fourier Knot";
                        this._freeze = false;
                        return;
                    }
                    this._loader.load(true);
                    yield Overlay_2.Loader.timeout(10);
                    this._webGPUCalc.initKnot(this.fourierKnot.exportKIArr());
                    yield this._webGPUCalc.findCircles(this.quintuples, this._knotMenu.doubleCheck, this._knotMenu.maxCircles, this._knotMenu.knotDivision, this._loader);
                    this._loader.load(false);
                    this._knotMenu.resetCircleOption();
                    if (!this._webGPUCalc.calculated) {
                        this._knotMenu.sceneType = "Fourier Knot";
                        this._freeze = false;
                        return;
                    }
                    this._knotMenu.sceneType = "Quintuples";
                    this.quintuples.player.reset();
                }
                else if (str === "Fourier Knot") {
                    this._loader.load(true);
                    this._loader.text = "laying out the diagram";
                    yield Overlay_2.Loader.timeout(10);
                    this.startFlow();
                    this._loader.load(false);
                }
                this._freeze = false;
            });
        }
        // Lays out the drawn diagram and lets it go.
        startFlow() {
            this._fourierKnot.deleteData();
            try {
                this._relaxation = new Lift_1.Relaxation(this.editor.diagram);
            }
            catch (e) {
                this._relaxation = null;
                this._knotMenu.sceneType = "Linked Knot";
                alert(e.message + " Try spreading the strands and crossings further apart, or removing some crossings.");
                return;
            }
            this._energyScale = new Coloring_1.EnergyScale(this._relaxation.flow.density);
            this.showFlow();
            this._flowing = true;
            this._hold = HoldTime;
            this._lastFrame = performance.now();
            this._knotMenu.sceneType = "Fourier Knot";
            this._knotMenu.forgetCircles();
            this.showFlowStatus();
            this.onFlowStart();
        }
        // Stops where the knot is now, so that its circles can be computed, or carries on.
        toggleFlow() {
            if (this._flowing) {
                this.finishFlow();
            }
            else if (this._relaxation && !this._relaxation.settled) {
                this._fourierKnot.deleteData();
                this._flowing = true;
                this._lastFrame = performance.now();
                this._knotMenu.forgetCircles();
                this._knotMenu.resetCircleOption();
                this.showFlowStatus();
            }
        }
        // The diagram changed, so the curve no longer belongs to it.
        dropFlow() {
            this._relaxation = null;
            this._flowing = false;
            this._fourierKnot.deleteData();
        }
        get flowing() {
            return this._flowing;
        }
        get canFlow() {
            return this._relaxation !== null && (this._flowing || !this._relaxation.settled);
        }
        // Takes as many steps as the time since the last frame allows.
        flow() {
            const relaxation = this._relaxation;
            const start = performance.now(), elapsed = Math.min(100, start - this._lastFrame);
            this._lastFrame = start;
            if (this._hold > 0) {
                this._hold -= elapsed;
                if (this._hold <= 0) {
                    this.onFlowMove();
                }
                return;
            }
            let distance = elapsed * Pace;
            while (distance > 0 && !relaxation.settled && performance.now() - start < FrameBudget) {
                distance -= relaxation.advance();
            }
            this.showFlow();
            if (relaxation.settled) {
                this.finishFlow();
            }
            else {
                this.showFlowStatus();
            }
        }
        showFlow() {
            const flow = this._relaxation.flow;
            this._flowKnot.showPoints(flow.points, this._energyScale.color(flow.density));
        }
        // Replaces the polygon by the Fourier series that the circle finder needs.
        finishFlow() {
            const relaxation = this._relaxation;
            this._flowing = false;
            const fit = relaxation.fit();
            if (fit) {
                this._nodeArr = fit.nodeArr;
                this._terms = fit.terms;
                this._fourierKnot.calcFourierFromLinked(fit.nodeArr, fit.terms);
                // The Fourier series starts at the last corner.
                const density = relaxation.flow.density;
                this._energyColor = this._energyScale.color(density, 1 / density.length);
            }
            this.showFlowStatus(fit !== null);
        }
        showFlowStatus(fitted = false) {
            const relaxation = this._relaxation;
            const energy = "energy " + relaxation.flow.energy.toFixed(1);
            let text = `Relaxing: step ${relaxation.steps}, ${energy}`;
            if (!this._flowing) {
                text = `${relaxation.settled ? "Settled" : "Paused"} after ${relaxation.steps} steps, ${energy}. `;
                if (!fitted) {
                    text += relaxation.settled ? "No Fourier series follows this curve closely enough to find circles on it."
                        : "The strands are still too close together to find circles. Let it relax further.";
                }
                else if (this._fourierKnot.isRound) {
                    text += "This is a round circle. Any five of its points lie on a common circle, so there are none to find.";
                }
                else {
                    text += `Fitted with ${this._terms} Fourier terms. Same Jones polynomial as the diagram.`
                        + (this.webGPUCalc.ready ? "" : " Finding circles needs WebGPU, which this browser lacks.");
                }
            }
            this._knotMenu.flowStatus(text);
        }
        setPresetData(frames, knotDivision, nodeArr, terms = 6) {
            this._knotMenu.sceneType = "Quintuples";
            this._nodeArr = nodeArr;
            this._terms = terms;
            this.fourierKnot.calcFourierFromLinked(nodeArr, terms);
            this.quintuples.setFrameData(frames, knotDivision, this.fourierKnot.curve);
        }
        // Gives the Fourier knot the colours that suit the scene, if it does not have them yet.
        colorKnot(style, data) {
            if (this._shown.style === style && this._shown.data === data) {
                return;
            }
            this._shown = { style, data };
            const knot = this._fourierKnot;
            if (style === "gray") {
                knot.restyle(() => Coloring_1.Gray, knot.thickRadius);
            }
            else if (style === "count") {
                const colors = (0, Coloring_1.countColors)(this.quintuples.frames, this.quintuples.mu);
                this._knotMenu.showCounts(colors);
                knot.restyle(colors.color);
            }
            else {
                knot.restyle(style === "energy" ? this._energyColor : null);
            }
            this.quintuples.extraRadius = knot.radius - FourierKnot_2.ThinRadius;
        }
        drawScene(gl, program, view, preset) {
            if (this._freeze) {
                return;
            }
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            if ((this.sceneType == "Quintuples") || preset) {
                const style = this._knotMenu.coloring;
                this.colorKnot(style, this._quintpules.frames);
                const draw = (withProgram) => {
                    this._fourierKnot.draw(gl, withProgram);
                    this._quintpules.draw(gl, withProgram);
                };
                if (style === "gray") {
                    this._lamp.size = this._knotMenu.lampSize;
                    this._lamp.light(gl, program, view, this._fourierKnot.extent, draw);
                }
                this._fourierKnot.draw(gl, program);
                this._quintpules.draw(gl, program, () => {
                    if (style === "gray") {
                        this._lamp.brighten(gl, program);
                    }
                });
                this._lamp.off(gl, program);
                this._quintpules.advance();
            }
            else if (this.sceneType == "Fourier Knot") {
                if (this._flowing) {
                    this.flow();
                }
                if (this._fourierKnot.hasCurve) {
                    this.colorKnot("energy", this._energyColor);
                }
                (this._fourierKnot.hasCurve ? this._fourierKnot : this._flowKnot).draw(gl, program);
            }
        }
        get editor() {
            return this._editor;
        }
        get fourierKnot() {
            return this._fourierKnot;
        }
        get quintuples() {
            return this._quintpules;
        }
        get webGPUCalc() {
            return this._webGPUCalc;
        }
        get knotMenu() {
            return this._knotMenu;
        }
        btnManager() {
            this._knotMenu.disableAdvance();
            this._knotMenu.disableDelete();
        }
        exportData() {
            const data = {
                wrongPolyList: this.webGPUCalc.wrongPoly,
                frames: this.quintuples.frames,
                knotDivision: this.quintuples.player.max,
                nodeArr: this._nodeArr,
                terms: this._terms,
            };
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {
                type: "text/plain"
            }));
            a.setAttribute("download", "data.knot");
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    }
    exports.Scene = Scene;
    class KnotMenu {
        constructor(scene) {
            this._scene = scene;
            this._sceneType = "Linked Knot";
            this._advance = document.getElementById("advance scene");
            this._delete = document.getElementById("delete scene");
            this._flowPanel = document.getElementById("flow-panel");
            this._flowStatus = document.getElementById("flow-status");
            this._flowPause = document.getElementById("flow-pause");
            this._flowRestart = document.getElementById("flow-restart");
            this._colorTools = document.getElementById("color-tools");
            this._coloring = "gray";
            this._lampSize = document.getElementById("lamp-size");
            this._cameraButton = document.getElementById("camera button");
            this._doubleCheck = {
                overlay: document.getElementById("delete-check"),
                confirm: document.getElementById("delete-confirm"),
                cancel: document.getElementById("delete-cancel"),
            };
            this._slider = {
                linkedKnot: document.getElementById("Linked Knot"),
                fourierKnot: document.getElementById("Fourier Knot"),
                quintuples: document.getElementById("Quintuples"),
            };
            this._slider.fourierKnot.disabled = true;
            this._slider.quintuples.disabled = true;
            this._circleOptions = {
                overlay: document.getElementById("circle options"),
                doubleCheck: document.getElementById("double check box"),
                maxCircles: new Overlay_2.DropDown("circle max dropdown", 16),
                knotDivision: new Overlay_2.DropDown("knotDivision", 2000),
                submit: document.getElementById("confirm calculate"),
                cancel: document.getElementById("cancel calculate"),
            };
            this.sceneType = "Linked Knot";
            this.cancelBtnResponse();
        }
        Disable(bool) {
            var _a;
            (_a = document.getElementById("scene manager")) === null || _a === void 0 ? void 0 : _a.classList.toggle("hidden", bool);
        }
        initCallback() {
            this._advance.addEventListener('click', () => { this.advanceBtnResponse(); });
            this._delete.addEventListener('click', () => { this.deleteBtnResponse(); });
            this._flowPause.addEventListener('click', () => { this._scene.toggleFlow(); });
            this._flowRestart.addEventListener('click', () => { this._scene.startFlow(); });
            this._doubleCheck.confirm.addEventListener('click', () => { this.confirmBtnResponse(); });
            this._doubleCheck.cancel.addEventListener('click', () => { this.cancelBtnResponse(); });
            this._colorTools.querySelectorAll("button").forEach((b) => {
                b.addEventListener('click', () => {
                    this.coloring = b.value;
                    b.blur(); // so that the space bar still pauses the animation
                });
            });
            this._lampSize.addEventListener('change', () => { this._lampSize.blur(); });
            document.addEventListener('mousedown', (event) => {
                if ((this.sceneType === "Linked Knot") && !(this._doubleCheck.overlay.contains(event.target)) && !(this._doubleCheck.overlay.classList.contains("hidden"))) {
                    this._doubleCheck.overlay.classList.toggle("hidden", true);
                }
            });
            this._slider.linkedKnot.addEventListener('click', () => { this.sceneSelect(); });
            this._slider.fourierKnot.addEventListener('click', () => { this.sceneSelect(); });
            this._slider.quintuples.addEventListener('click', () => { this.sceneSelect(); });
            this._circleOptions.submit.addEventListener('click', () => { this._circleOptions.overlay.classList.toggle('hidden', true); this._scene.advanceScene("Quintuples"); });
            this._circleOptions.cancel.addEventListener('click', () => { this.resetCircleOption(); });
        }
        get coloring() {
            return this._coloring;
        }
        set coloring(coloring) {
            var _a, _b;
            this._coloring = coloring;
            this._colorTools.querySelectorAll("button").forEach((b) => {
                b.setAttribute("aria-pressed", String(b.value === coloring));
            });
            (_a = document.getElementById("count-legend")) === null || _a === void 0 ? void 0 : _a.classList.toggle("hidden", coloring !== "count");
            (_b = document.getElementById("lamp-tools")) === null || _b === void 0 ? void 0 : _b.classList.toggle("hidden", coloring !== "gray");
        }
        // The radius of the lamp divided by its distance. The slider is finer at the small end.
        get lampSize() {
            return 0.15 * Math.pow(Number(this._lampSize.value) / 100, 2);
        }
        // The legend for the numbers of circles. With many different numbers it only shows some of them.
        showCounts({ legend, unsure }) {
            const most = 8, step = Math.max(1, (legend.length - 1) / (most - 1));
            const shown = Array.from({ length: Math.min(most, legend.length) }, (_, i) => legend[Math.round(i * step)]);
            const entries = shown.map(({ count, color }) => [String(count), color]);
            if (unsure > 0) {
                const percent = 100 * unsure;
                entries.push([`circles missed here (${percent < 1 ? "under 1" : percent.toFixed(0)}%)`, Coloring_1.Unsure]);
            }
            const place = document.getElementById("count-colors");
            place.replaceChildren(...entries.map(([text, color]) => {
                const entry = document.createElement("span");
                entry.textContent = text;
                entry.style.setProperty("--swatch", `rgb(${Array.from(color, (c) => Math.round(255 * c)).join(",")})`);
                return entry;
            }));
        }
        // The smooth curve and its circles belong to the old diagram once the diagram changes.
        diagramChanged() {
            this._scene.dropFlow();
            this._slider.fourierKnot.disabled = true;
            this.forgetCircles();
            this.disableAdvance();
            this.disableDelete();
        }
        // The circles belong to the curve they were computed on.
        forgetCircles() {
            this._slider.quintuples.disabled = true;
        }
        flowStatus(text) {
            this._flowStatus.textContent = text;
            this._flowPause.textContent = this._scene.flowing ? "Pause" : "Resume";
            this._flowPause.disabled = !this._scene.canFlow;
            this.disableAdvance();
        }
        advanceBtnResponse() {
            if (this.sceneType === "Linked Knot") {
                this._scene.advanceScene("Fourier Knot");
            }
            else if (this.sceneType === "Fourier Knot") {
                this._circleOptions.overlay.classList.toggle('hidden', false);
            }
        }
        resetCircleOption() {
            this._circleOptions.knotDivision.reset();
            this._circleOptions.maxCircles.reset();
            this._circleOptions.doubleCheck.checked = true;
            this._circleOptions.overlay.classList.toggle('hidden', true);
        }
        get knotDivision() {
            return this._circleOptions.knotDivision.value;
        }
        get maxCircles() {
            return this._circleOptions.maxCircles.value;
        }
        get doubleCheck() {
            return this._circleOptions.doubleCheck.checked;
        }
        deleteBtnResponse() {
            if (this.sceneType === "Linked Knot") {
                this._doubleCheck.overlay.classList.toggle('hidden', false);
            }
        }
        confirmBtnResponse() {
            if (this.sceneType === "Linked Knot") {
                this._scene.editor.clear();
                this._doubleCheck.overlay.classList.toggle("hidden", true);
                this.disableDelete();
                this.disableAdvance();
            }
        }
        cancelBtnResponse() {
            this._doubleCheck.overlay.classList.toggle('hidden', true);
        }
        disableDelete() {
            if ((this.sceneType == "Linked Knot") && !this._scene.editor.diagram.isEmpty) {
                this._delete.classList.toggle('hidden', false);
            }
            else {
                this._delete.classList.toggle('hidden', true);
            }
        }
        disableAdvance() {
            if (this.sceneType == "Linked Knot") {
                this._advance.disabled = !this._scene.editor.diagram.isKnot;
            }
            else if (this.sceneType == "Fourier Knot") {
                const knot = this._scene.fourierKnot;
                this._advance.disabled = !knot.hasCurve || knot.intersecting || knot.isRound || !this._scene.webGPUCalc.ready;
            }
        }
        sceneSelect() {
            if (this._slider.linkedKnot.checked) {
                this.sceneType = "Linked Knot";
            }
            else if (this._slider.fourierKnot.checked) {
                this.sceneType = "Fourier Knot";
            }
            else if (this._slider.quintuples.checked) {
                this.sceneType = "Quintuples";
            }
        }
        get sceneType() {
            return this._sceneType;
        }
        set sceneType(scenetype) {
            var _a;
            this._sceneType = scenetype;
            if (this.sceneType == "Linked Knot") {
                this._slider.linkedKnot.checked = true;
                this._scene.editor.Disable(false);
                this._scene.quintuples.player.Disable(true);
                this._advance.textContent = "Relax Knot";
            }
            else if (this.sceneType == "Fourier Knot") {
                this._slider.fourierKnot.disabled = false;
                this._slider.fourierKnot.checked = true;
                this._scene.editor.Disable(true);
                this._scene.quintuples.player.Disable(true);
                this._advance.textContent = "Find Circles";
            }
            else if (this.sceneType == "Quintuples") {
                this._slider.quintuples.disabled = false;
                this._slider.quintuples.checked = true;
                this._scene.editor.Disable(true);
                this._scene.quintuples.player.Disable(false);
            }
            this._flowPanel.classList.toggle("hidden", this.sceneType != "Fourier Knot");
            (_a = document.getElementById("circle-legends")) === null || _a === void 0 ? void 0 : _a.classList.toggle("hidden", this.sceneType != "Quintuples");
            this._cameraButton.classList.toggle("hidden", this.sceneType == "Linked Knot");
            this._advance.setAttribute('sceneType', this._sceneType);
            this.disableAdvance();
            this.disableDelete();
            this.resetCircleOption();
            this._circleOptions.overlay.classList.toggle('hidden', true);
        }
    }
    exports.KnotMenu = KnotMenu;
});
define("libs/controls/App", ["require", "exports", "../../shaders/MainVertex.glsl", "../../shaders/MainFrag.glsl", "libs/utils/glUtils", "libs/models/Camera", "libs/models/Light", "libs/controls/Scene", "libs/controls/Overlay"], function (require, exports, MainVertex_glsl_1, MainFrag_glsl_1, glUtils_5, Camera_2, Light_1, Scene_1, Overlay_3) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.App = void 0;
    MainVertex_glsl_1 = __importDefault(MainVertex_glsl_1);
    MainFrag_glsl_1 = __importDefault(MainFrag_glsl_1);
    class App {
        constructor(canvas) {
            this.canvas = canvas;
            this.gl = glUtils_5.glUtils.checkWebGL(this.canvas);
            this.programs = {
                render: glUtils_5.glUtils.createProgram(this.gl, MainVertex_glsl_1.default, MainFrag_glsl_1.default)
            };
            this.scene = new Scene_1.Scene();
            this.ui = {
                left_down: false,
                wheel_down: false,
                mouse: {
                    lastX: 0,
                    lastY: 0,
                },
                shift: false,
                space: false,
            };
            this._fps = {
                fpsLimit: 30,
                prev: 0,
            };
            this._infoPage = {
                hidden: true,
                overlay: document.getElementById("about overlay"),
                btn: document.getElementById("about button"),
                exit: document.getElementById("info-exit"),
            };
            this._presetPage = {
                preset: false,
                presetOverlay: document.getElementById("preset-overlay")
            };
        }
        Initialize() {
            this.scene.webGPUCalc.Initialize()
                .catch((e) => { console.warn("Circles cannot be computed: " + e.message); });
            this.initPreLoadCallbacks();
        }
        initGL() {
            this.gl.clearColor(0.9855, 0.9867, 0.9812, 1);
            this.gl.enable(this.gl.DEPTH_TEST);
            this.gl.useProgram(this.programs.render);
            Light_1.Light.setLight(this.gl, this.programs.render, [50, 50, 50]);
            this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
            this.gl.blendEquation(this.gl.FUNC_ADD);
        }
        initPreLoadCallbacks() {
            var _a;
            document.addEventListener('click', (event) => {
                var _a, _b;
                if (this._infoPage.btn.contains(event.target)) {
                    this._infoPage.overlay.classList.toggle("hidden", false);
                    this._infoPage.hidden = false;
                    //@ts-ignore
                    this._infoPage.overlay.querySelector("#info-content").scrollTop = 0;
                    return;
                }
                else if (this._infoPage.exit.contains(event.target)) {
                    this._infoPage.overlay.classList.toggle("hidden", true);
                    this._infoPage.hidden = true;
                }
                else if (!this._infoPage.hidden && !((_a = this._infoPage.overlay.querySelector("#info-content")) === null || _a === void 0 ? void 0 : _a.contains(event.target)) && !((_b = this._infoPage.overlay.querySelector("#info-menu")) === null || _b === void 0 ? void 0 : _b.contains(event.target))) {
                    this._infoPage.overlay.classList.toggle("hidden", true);
                    this._infoPage.hidden = true;
                }
            });
            (_a = document.getElementById("camera button")) === null || _a === void 0 ? void 0 : _a.addEventListener('click', () => { this.camera.reset = true; });
            const elements = this._presetPage.presetOverlay.querySelectorAll(".button");
            for (let i = 0; i < elements.length; i++) {
                let temp = elements[i];
                temp.addEventListener('click', () => {
                    const value = temp.getAttribute("value");
                    if (value === "New Knot") {
                        window.addEventListener("beforeunload", (event) => {
                            event.returnValue = true;
                        });
                        this._presetPage.preset = false;
                        this.scene.knotMenu.Disable(false);
                        this.run();
                    }
                    else {
                        const myRequest = new Request(value ? value : "");
                        fetch(myRequest)
                            .then((response) => response.json())
                            .then((data) => __awaiter(this, void 0, void 0, function* () {
                            const loader = document.getElementById("loader2");
                            loader === null || loader === void 0 ? void 0 : loader.classList.toggle("hidden", false);
                            yield Overlay_3.Loader.timeout(10);
                            this.scene.setPresetData(data.frames, data.knotDivision, data.nodeArr, data.terms);
                            this._presetPage.preset = true;
                            yield Overlay_3.Loader.timeout(100);
                            loader === null || loader === void 0 ? void 0 : loader.classList.toggle("hidden", true);
                            yield Overlay_3.Loader.timeout(10);
                            this.run();
                        })).catch(console.error);
                    }
                });
            }
        }
        initCallbacks() {
            this.canvas.addEventListener('mousedown', (event) => { this.mouseDown(event); });
            document.addEventListener("mouseup", (event) => { this.mouseUp(event); });
            document.addEventListener("click", (event) => {
                this.scene.btnManager();
                this.configCamera();
            });
            document.addEventListener("mousemove", (event) => { this.mouseMove(event); });
            document.addEventListener("keydown", (event) => { this.keyDown(event); });
            document.addEventListener("keyup", (event) => { this.keyUp(event); });
            window.addEventListener("resize", () => { this.resizer(); });
            this.canvas.addEventListener("wheel", (event) => {
                this.zoom(event);
                if (event.ctrlKey == true) {
                    event.preventDefault();
                }
            }, { passive: false });
        }
        configCamera() {
            this.camera.update(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
            this.camera.setRay();
        }
        run() {
            var _a;
            this._presetPage.presetOverlay.classList.toggle('hidden', true);
            (_a = document.getElementById("container")) === null || _a === void 0 ? void 0 : _a.classList.toggle('hidden', false);
            this.camera = new Camera_2.Camera();
            if (this._presetPage.preset) {
                this.camera.changeBase({
                    theta: 0.7,
                    phi: 0.7,
                    radius: 16,
                    trans: [0, 0, 0],
                });
            }
            this.scene.onFlowStart = () => { this.camera.lookDown(); this.configCamera(); };
            this.scene.onFlowMove = () => { this.camera.reset = true; };
            this.initGL();
            this.initCallbacks();
            this.resizer();
            requestAnimationFrame(this.animate.bind(this));
        }
        animate(time) {
            requestAnimationFrame(this.animate.bind(this));
            if (this.camera.reset) {
                this.camera.resetCam(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
            }
            const deltaTime = (time - this._fps.prev);
            if (deltaTime < ((1000 / this._fps.fpsLimit) - 0.1)) {
                return;
            }
            this.scene.drawScene(this.gl, this.programs.render, this.camera.view, this._presetPage.preset);
        }
        keyDown(event) {
            this.ui.shift = event.shiftKey;
            if (event.key == " " ||
                event.code == "Space" ||
                event.keyCode == 32) {
                this.ui.space = true;
            }
            if ((event.key == '=' && event.ctrlKey == true) || (event.key == '-' && event.ctrlKey == true)) {
                event.preventDefault();
            }
        }
        keyUp(event) {
            this.ui.shift = event.shiftKey;
            if (event.key == " " ||
                event.code == "Space") {
                this.ui.space = false;
                if (this.scene.sceneType == "Quintuples") {
                    this.scene.quintuples.player.play = !this.scene.quintuples.player.play;
                }
            }
        }
        mouseDown(event) {
            if (this.camera.reset) {
                this.camera.reset = false;
                this.configCamera();
            }
            if (event.button == 0) {
                this.ui.left_down = true;
            }
            if (event.button == 1) {
                this.ui.wheel_down = true;
            }
        }
        mouseUp(event) {
            if (event.button == 0) {
                this.ui.left_down = false;
            }
            if (event.button == 1) {
                this.ui.wheel_down = false;
            }
            this.camera.setRay();
        }
        mouseMove(event) {
            const x = event.clientX;
            const y = event.clientY;
            if (this.ui.left_down || this.ui.wheel_down) {
                const factor = 1 / this.canvas.height;
                const dx = factor * (x - this.ui.mouse.lastX);
                const dy = factor * (y - this.ui.mouse.lastY);
                if (this.ui.left_down && !this.ui.shift) {
                    this.camera.addAngle(dx, dy);
                }
                else {
                    this.camera.transform(dx, dy, false);
                }
                this.camera.update(this.gl, this.programs.render, this.canvas.width, this.canvas.height);
            }
            this.ui.mouse.lastX = x;
            this.ui.mouse.lastY = y;
        }
        zoom(event) {
            this.camera.reset = false;
            this.camera.addRadius(event.deltaY);
            this.configCamera();
        }
        resizer() {
            this.scene.quintuples.player.resize();
            this.resizeCanvasToDisplaySize();
            this.configCamera();
        }
        resizeCanvasToDisplaySize() {
            const dpr = window.devicePixelRatio;
            const { width, height } = this.canvas.getBoundingClientRect();
            const displayWidth = Math.round(width * dpr);
            const displayHeight = Math.round(height * dpr);
            this.canvas.width = displayWidth;
            this.canvas.height = displayHeight;
        }
    }
    exports.App = App;
});
define("main", ["require", "exports", "libs/controls/App"], function (require, exports, App_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    const canvas = document.getElementById("gfx-main");
    const errorScreen = document.getElementById("error-screen");
    function main() {
        return __awaiter(this, void 0, void 0, function* () {
            var app;
            try {
                app = new App_1.App(canvas);
                app.Initialize();
            }
            catch (e) {
                console.log(e);
                errorScreen.textContent = e.message + "\n\n Try a new version of Chrome.";
                errorScreen.classList.remove("hidden");
                throw new Error("Quit app due to error.");
            }
        });
    }
    let check = false;
    (function (a) { if (/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(a) || /1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0, 4)))
        check = true; })(navigator.userAgent);
    if (check) {
        errorScreen.textContent = "Mobile and Tablets not supported.";
        errorScreen.classList.remove("hidden");
        throw new Error("Use chrome on PC");
    }
    else {
        main();
    }
});

load("main");
})();
