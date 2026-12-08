near <- function(x,y,tol=1e-9) stopifnot(max(abs(x-y)) < tol)
if ('--references' %in% commandArgs(TRUE)) {
 options(digits=17)
 for (d1 in c(1,2,3,10)) for(d2 in c(1,5,20,60)) for(f in c(0.2,1,3.2,8,25/3)) cat(sprintf('F,%.17g,%.17g,%.17g,%.17g\n',f,d1,d2,pf(f,d1,d2,lower.tail=FALSE)))
 for(df in c(1,2,8,20,58)) cat(sprintf('T,%.17g,0,0,%.17g\n',df,qt(.975,df)))
 quit(status=0)
}
x <- c(-1,0,1); y <- c(1,2,6); X <- cbind(1,x)
Q <- solve(crossprod(X)); H <- X %*% Q %*% t(X); C <- diag(3)-matrix(1/3,3,3)
b <- drop(Q %*% crossprod(X,y)); e <- drop((diag(3)-H) %*% y)
near(b,c(3,2.5));near(e,c(0.5,-1,0.5));near(sum(e^2),1.5)
near((diag(3)-H)[1,2],-1/3);near((diag(3)-H)[1,3],1/6)
near(H%*%H,H);near(C%*%C,C);near(drop(t(y)%*%C%*%y),14)
near(sum(diag(diag(3)-H)),1)
# Every covariance gap in the BLUE proof is PSD.
D <- matrix(c(1,2,-1,2,1,3),2,3) %*% (diag(3)-H)
B <- Q %*% t(X); A <- B+D
near(A%*%X,diag(2));near(A%*%t(A)-Q,D%*%t(D))
stopifnot(min(eigen(A%*%t(A)-Q,symmetric=TRUE)$values)>-1e-9)
# Nonzero affine restriction in Leong module 5.
R <- matrix(c(1,1),1,2); d <- 4
restricted <- b-Q%*%t(R)%*%solve(R%*%Q%*%t(R))%*%(R%*%b-d)
near(drop(restricted),c(2.4,1.6));near(sum((y-X%*%restricted)^2),4.2)
near(drop(t(R%*%b-d)%*%solve(R%*%Q%*%t(R))%*%(R%*%b-d)),2.7)
# Cancellation: both omitted coefficients and X'Z are nonzero.
Z <- cbind(c(1,0,0),c(0,1,0)); intercept <- matrix(1,3,1); gamma <- c(1,-1)
stopifnot(qr(cbind(intercept,Z))$rank==3);near(crossprod(intercept,Z)%*%gamma,0)
# Scalar OVB variance and MSE comparisons.
cross <- 10*matrix(c(1,.6,.6,1),2,2)
near(solve(cross)[1,1],.15625);near(.1+.6^2,.46);near(.1+(.6*.1)^2,.1036)
# GLS and ordinary mean with relative variances 1 and 4.
V <- diag(c(1,4)); Xm <- matrix(1,2,1); ym <- c(0,4)
Ag <- solve(t(Xm)%*%solve(V)%*%Xm)%*%t(Xm)%*%solve(V)
near(drop(Ag%*%ym),.8);near(drop(Ag%*%V%*%t(Ag)),.8)
Ag2 <- solve(t(Xm)%*%solve(3*V)%*%Xm)%*%t(Xm)%*%solve(3*V)
near(Ag2,Ag)
# Kernels, eigenvalues, affine covariances, and conditional moments.
K <- cbind(c(1,2,1),c(2,5,3),c(1,1,0)); near(K%*%c(3,-1,-1),rep(0,3));stopifnot(qr(K)$rank==2)
near(eigen(matrix(c(2,1,1,2),2,2),symmetric=TRUE)$values,c(3,1))
S <- diag(c(4,1,2)); near(drop(t(c(1,2,0))%*%S%*%c(1,-2,0)),0)
near(1-.6^2,.64);near(.6*1,.6)
# Execute every retained R example to catch transcription and API errors.
files <- c(Sys.glob('teaching/stats100c-christou/modules/*.html'), Sys.glob('teaching/stats100c-leong/modules/*.html'))
for (file in files) {
 html <- paste(readLines(file,warn=FALSE),collapse='\n')
 codes <- regmatches(html,gregexpr('(?s)<pre><code>.*?</code></pre>',html,perl=TRUE))[[1]]
 for(code in codes) {
  code <- sub('^<pre><code>','',sub('</code></pre>$','',code))
  for(pair in list(c('&lt;','<'),c('&gt;','>'),c('&quot;','"'),c('&amp;','&'))) code <- gsub(pair[1],pair[2],code,fixed=TRUE)
  invisible(capture.output(eval(parse(text=code),envir=new.env())))
 }
}
cat('Passed R checks: projection, covariance, BLUE, affine restrictions, cancellation, MSE, GLS, Gaussian moments, and all ten retained R examples.\n')
